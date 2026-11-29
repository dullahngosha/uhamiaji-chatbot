package tz.kalenda.uhamiaji;

import android.app.WallpaperManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Build;
import android.provider.Settings;
import android.util.Base64;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.concurrent.TimeUnit;

/** Screen saver (Daydream) na wallpaper za mbuga za Tanzania. */
@CapacitorPlugin(name = "KuSaver")
public class KuSaverPlugin extends Plugin {
    static final String WORK = "ku-wallpaper";

    @PluginMethod
    public void openUrl(PluginCall call) {
        String u = call.getString("url", "");
        if (!u.startsWith("https://www.google.com/maps/")) { call.reject("url"); return; }
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, android.net.Uri.parse(u));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) { call.reject(e.getMessage()); }
    }

    @PluginMethod
    public void openDreamSettings(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_DREAM_SETTINGS);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        } catch (Exception e) {
            Intent i = new Intent(Settings.ACTION_DISPLAY_SETTINGS);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        }
        call.resolve();
    }

    /** Je, Kalenda ya Mjue Jirani Yako ndiyo screen saver iliyochaguliwa? */
    @PluginMethod
    public void dreamStatus(PluginCall call) {
        com.getcapacitor.JSObject r = new com.getcapacitor.JSObject();
        try {
            String comp = Settings.Secure.getString(getContext().getContentResolver(), "screensaver_components");
            int en = Settings.Secure.getInt(getContext().getContentResolver(), "screensaver_enabled", 1);
            r.put("ours", comp != null && comp.contains(getContext().getPackageName()));
            r.put("enabled", en == 1);
            r.put("known", true);
        } catch (Exception e) { r.put("known", false); r.put("ours", false); r.put("enabled", false); }
        call.resolve(r);
    }

    /** Inaweka picha (JPEG base64) kama wallpaper: which = "home" | "lock" | "both". */
    @PluginMethod
    public void setWallpaper(PluginCall call) {
        String data = call.getString("data");
        if (data == null || data.isEmpty()) { call.reject("Hakuna picha"); return; }
        new Thread(() -> {
            try {
                byte[] b = Base64.decode(data, Base64.DEFAULT);
                Bitmap bmp = BitmapFactory.decodeByteArray(b, 0, b.length);
                if (bmp == null) { call.reject("Picha si sahihi"); return; }
                apply(getContext(), bmp, call.getString("which", "both"));
                call.resolve();
            } catch (Exception e) { call.reject("Imeshindikana: " + e.getMessage()); }
        }).start();
    }

    /** Washa/zima kubadilisha wallpaper yenyewe kila dakika 30 hata app ikiwa imefungwa. */
    @PluginMethod
    public void setAutoWallpaper(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        Context c = getContext();
        WorkManager wm = WorkManager.getInstance(c);
        if (on) {
            JSArray items = call.getArray("items");
            c.getSharedPreferences(WallpaperWorker.PREFS, Context.MODE_PRIVATE).edit()
                .putString("items", items == null ? "[]" : items.toString()).putString("which", call.getString("which", "both")).apply();
            PeriodicWorkRequest req = new PeriodicWorkRequest.Builder(WallpaperWorker.class, 30, TimeUnit.MINUTES).build();
            wm.enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.UPDATE, req);
        } else {
            wm.cancelUniqueWork(WORK);
        }
        call.resolve();
    }

    /** Data ya wallpaper inayosonga (vikumbusho, picha, jina) */
    @PluginMethod
    public void setWallData(PluginCall call) {
        KuLiveWallpaper.saveData(getContext(), call.getString("json", "{}"));
        call.resolve();
    }

    /** Fungua skrini ya mfumo ya kuweka wallpaper inayosonga (ikiwa tayari imechaguliwa). */
    @PluginMethod
    public void openLiveWallpaper(PluginCall call) {
        Context c = getContext();
        try {
            Intent i = new Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER);
            i.putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, new ComponentName(c, KuLiveWallpaper.class));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(i);
            call.resolve();
        } catch (Exception e) {
            try {
                Intent i = new Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                c.startActivity(i);
                call.resolve();
            } catch (Exception e2) { call.reject("Haipatikani"); }
        }
    }

    /** Je, wallpaper inayosonga ya app hii ndiyo iliyowekwa? */
    @PluginMethod
    public void liveStatus(PluginCall call) {
        JSObject r = new JSObject();
        try {
            android.app.WallpaperInfo wi = WallpaperManager.getInstance(getContext()).getWallpaperInfo();
            r.put("ours", wi != null && getContext().getPackageName().equals(wi.getPackageName()));
        } catch (Exception e) { r.put("ours", false); }
        call.resolve(r);
    }

    /** Kitendo kilichoombwa kutoka kwenye wallpaper (mf. "hamahama" au "item:<id>"), kinasomwa mara moja. */
    @PluginMethod
    public void takeLaunch(PluginCall call) {
        JSObject r = new JSObject();
        String a = MainActivity.pendingOpen; MainActivity.pendingOpen = null;
        if (a != null) r.put("open", a);
        call.resolve(r);
    }

    static void apply(Context c, Bitmap bmp) throws Exception { apply(c, bmp, c.getSharedPreferences(WallpaperWorker.PREFS, Context.MODE_PRIVATE).getString("which", "both")); }

    static void apply(Context c, Bitmap bmp, String which) throws Exception {
        WallpaperManager wm = WallpaperManager.getInstance(c);
        int f = "home".equals(which) ? WallpaperManager.FLAG_SYSTEM : "lock".equals(which) ? WallpaperManager.FLAG_LOCK : (WallpaperManager.FLAG_SYSTEM | WallpaperManager.FLAG_LOCK);
        if (Build.VERSION.SDK_INT >= 24) wm.setBitmap(bmp, null, true, f);
        else wm.setBitmap(bmp);
    }
}
