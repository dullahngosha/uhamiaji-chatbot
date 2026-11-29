package tz.kalenda.uhamiaji;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.util.DisplayMetrics;
import androidx.annotation.NonNull;
import androidx.work.Worker;
import androidx.work.WorkerParameters;
import java.io.InputStream;
import org.json.JSONArray;
import org.json.JSONObject;

/** Inabadilisha wallpaper kwa picha ya mbuga inayofuata (kila dakika 30), pamoja na jina la mahali. */
public class WallpaperWorker extends Worker {
    static final String PREFS = "ku_wallpaper";

    public WallpaperWorker(@NonNull Context c, @NonNull WorkerParameters p) { super(c, p); }

    @NonNull
    @Override
    public Result doWork() {
        Context c = getApplicationContext();
        try {
            JSONArray items = new JSONArray(c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("items", "[]"));
            int n = items.length();
            if (n == 0) return Result.success();
            long slot = System.currentTimeMillis() / (30L * 60 * 1000);
            for (int k = 0; k < n; k++) {
                JSONObject it = items.getJSONObject((int) ((slot + k) % n));
                Bitmap src;
                try (InputStream in = c.getAssets().open("public/img/parks/" + it.optString("f") + ".jpg")) { src = BitmapFactory.decodeStream(in); }
                catch (Exception e) { continue; }
                if (src == null) continue;
                KuSaverPlugin.apply(c, compose(c, src, it.optString("t"), it.optString("a"), it.optString("by")));
                return Result.success();
            }
            return Result.success();
        } catch (Exception e) {
            return Result.retry();
        }
    }

    static Bitmap compose(Context c, Bitmap src, String title, String area, String by) {
        DisplayMetrics dm = c.getResources().getDisplayMetrics();
        int W = Math.min(dm.widthPixels, dm.heightPixels), H = Math.max(dm.widthPixels, dm.heightPixels);
        if (W < 400) { W = 1080; H = 2340; }
        Bitmap out = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        Canvas g = new Canvas(out);
        float k = Math.max((float) W / src.getWidth(), (float) H / src.getHeight());
        int sw = Math.round(W / k), sh = Math.round(H / k), sx = (src.getWidth() - sw) / 2, sy = (src.getHeight() - sh) / 2;
        g.drawBitmap(src, new Rect(sx, sy, sx + sw, sy + sh), new Rect(0, 0, W, H), new Paint(Paint.FILTER_BITMAP_FLAG));
        // kivuli laini juu, mstari wa chapa na tarehe (saa hai iko kwenye wallpaper inayosonga)
        Paint scrim = new Paint();
        scrim.setShader(new android.graphics.LinearGradient(0, 0, 0, H * 0.6f, Color.argb(118, 4, 14, 24), Color.argb(0, 4, 14, 24), android.graphics.Shader.TileMode.CLAMP));
        g.drawRect(0, 0, W, H, scrim);
        float u = W / 100f, x = W * 0.07f, y = H * 0.22f, bw = u * 11, bh = u * 0.9f;
        float[][] seg = {{0, .38f}, {.38f, .44f}, {.44f, .56f}, {.56f, .62f}, {.62f, 1}};
        int[] col = {Color.rgb(30, 181, 58), Color.rgb(252, 209, 22), Color.rgb(17, 17, 17), Color.rgb(252, 209, 22), Color.rgb(0, 163, 221)};
        Paint fl = new Paint(Paint.ANTI_ALIAS_FLAG);
        for (int i = 0; i < 5; i++) { fl.setColor(col[i]); g.drawRect(x + bw * seg[i][0], y - bh, x + bw * seg[i][1], y, fl); }
        Paint p1 = new Paint(Paint.ANTI_ALIAS_FLAG); p1.setColor(Color.WHITE); p1.setShadowLayer(u * 1.4f, 0, u * 0.3f, Color.argb(110, 0, 0, 0));
        p1.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD)); p1.setTextSize(u * 2.7f); p1.setLetterSpacing(0.28f);
        g.drawText("MJUE JIRANI YAKO · LINDA TAIFA LAKO", x + bw + u * 2.4f, y + u * 0.45f, p1);
        p1.setLetterSpacing(0); p1.setTextSize(u * 6.6f);
        java.util.Calendar d = java.util.Calendar.getInstance();
        String[] dd = {"Jumapili", "Jumatatu", "Jumanne", "Jumatano", "Alhamisi", "Ijumaa", "Jumamosi"};
        String[] mm = {"Januari", "Februari", "Machi", "Aprili", "Mei", "Juni", "Julai", "Agosti", "Septemba", "Oktoba", "Novemba", "Desemba"};
        g.drawText(dd[d.get(java.util.Calendar.DAY_OF_WEEK) - 1] + ", " + d.get(java.util.Calendar.DAY_OF_MONTH) + " " + mm[d.get(java.util.Calendar.MONTH)] + " " + d.get(java.util.Calendar.YEAR), x, y + u * 12, p1);
        return out;
    }
}
