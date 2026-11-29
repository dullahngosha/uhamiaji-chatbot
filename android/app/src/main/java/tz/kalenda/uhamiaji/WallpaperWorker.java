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
        if (title != null && !title.isEmpty()) {
            float f = W * 0.036f, x = W * 0.05f, y = H * 0.78f;
            Paint p1 = new Paint(Paint.ANTI_ALIAS_FLAG); p1.setColor(Color.WHITE); p1.setTextSize(f); p1.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD));
            Paint p2 = new Paint(Paint.ANTI_ALIAS_FLAG); p2.setColor(Color.argb(210, 255, 255, 255)); p2.setTextSize(f * 0.68f);
            String t1 = "📍 " + title, t2 = (area == null ? "" : area) + (by == null || by.isEmpty() ? "" : "  ·  Picha: " + by);
            float bw = Math.max(p1.measureText(t1), p2.measureText(t2)) + f * 1.6f, bh = f * 2.9f;
            Paint bg = new Paint(Paint.ANTI_ALIAS_FLAG); bg.setColor(Color.argb(110, 8, 16, 40));
            Paint st = new Paint(Paint.ANTI_ALIAS_FLAG); st.setStyle(Paint.Style.STROKE); st.setStrokeWidth(2); st.setColor(Color.argb(90, 255, 255, 255));
            RectF r = new RectF(x, y, x + bw, y + bh);
            g.drawRoundRect(r, bh / 2.4f, bh / 2.4f, bg); g.drawRoundRect(r, bh / 2.4f, bh / 2.4f, st);
            g.drawText(t1, x + f * 0.8f, y + f * 1.3f, p1);
            g.drawText(t2, x + f * 0.8f, y + f * 2.3f, p2);
        }
        return out;
    }
}
