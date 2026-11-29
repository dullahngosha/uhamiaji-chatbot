package tz.kalenda.uhamiaji;

import android.app.WallpaperManager;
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

    /** Inaweka picha (JPEG base64) kama wallpaper ya skrini kuu na ya kufunga. */
    @PluginMethod
    public void setWallpaper(PluginCall call) {
        String data = call.getString("data");
        if (data == null || data.isEmpty()) { call.reject("Hakuna picha"); return; }
        new Thread(() -> {
            try {
                byte[] b = Base64.decode(data, Base64.DEFAULT);
                Bitmap bmp = BitmapFactory.decodeByteArray(b, 0, b.length);
                if (bmp == null) { call.reject("Picha si sahihi"); return; }
                apply(getContext(), bmp);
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
                .putString("items", items == null ? "[]" : items.toString()).apply();
            PeriodicWorkRequest req = new PeriodicWorkRequest.Builder(WallpaperWorker.class, 30, TimeUnit.MINUTES).build();
            wm.enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.UPDATE, req);
        } else {
            wm.cancelUniqueWork(WORK);
        }
        call.resolve();
    }

    static void apply(Context c, Bitmap bmp) throws Exception {
        WallpaperManager wm = WallpaperManager.getInstance(c);
        if (Build.VERSION.SDK_INT >= 24) wm.setBitmap(bmp, null, true, WallpaperManager.FLAG_SYSTEM | WallpaperManager.FLAG_LOCK);
        else wm.setBitmap(bmp);
    }
}
