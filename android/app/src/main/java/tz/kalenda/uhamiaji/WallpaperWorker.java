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
        drawPlace(g, W, H, u, title, area, by, 255);
        return out;
    }

    // Kibao cha mahali pa picha chenye alama ya ramani, juu ya vitufe vya simu. Kinarudisha eneo lake.
    static android.graphics.RectF drawPlace(Canvas g, int W, int H, float u, String title, String area, String by, int alpha) {
        if (title == null || title.isEmpty()) return null;
        String t2 = (area == null ? "" : area);
        if (by != null && !by.isEmpty()) t2 = (t2.isEmpty() ? "" : t2 + "  ·  ") + "Picha: " + by;
        boolean portrait = H >= W;
        float f1 = u * (portrait ? 3.9f : 2.0f), f2 = u * (portrait ? 2.6f : 1.35f);
        Paint a = new Paint(Paint.ANTI_ALIAS_FLAG);
        a.setTypeface(Typeface.create("sans-serif", Typeface.BOLD)); a.setTextSize(f1);
        float w1 = a.measureText(title);
        Paint b = new Paint(Paint.ANTI_ALIAS_FLAG);
        b.setTypeface(Typeface.create("sans-serif", Typeface.NORMAL)); b.setTextSize(f2);
        float maxW = W * (portrait ? 0.9f : 0.5f), ip = f1 * 1.9f;
        float w2 = Math.min(b.measureText(t2), maxW - ip - f1);
        float bw = Math.min(maxW, ip + Math.max(w1, w2) + f1 * 0.9f), bh = f1 * 2.9f;
        float px = W * (portrait ? 0.05f : 0.045f), py = H - (portrait ? H * 0.13f : H * 0.12f) - bh;
        android.graphics.RectF r = new android.graphics.RectF(px, py, px + bw, py + bh);
        Paint bg = new Paint(Paint.ANTI_ALIAS_FLAG); bg.setColor(Color.argb((int) (110 * alpha / 255f), 6, 20, 28));
        g.drawRoundRect(r, f1 * 0.8f, f1 * 0.8f, bg);
        bg.setStyle(Paint.Style.STROKE); bg.setStrokeWidth(Math.max(1, u * 0.15f)); bg.setColor(Color.argb((int) (60 * alpha / 255f), 255, 255, 255));
        g.drawRoundRect(r, f1 * 0.8f, f1 * 0.8f, bg);
        // alama ya ramani
        float cx = px + f1 * 0.95f, cy = py + bh * 0.42f, rr = f1 * 0.42f;
        android.graphics.Path pin = new android.graphics.Path();
        pin.addArc(new android.graphics.RectF(cx - rr, cy - rr, cx + rr, cy + rr), 150, 240);
        pin.lineTo(cx, cy + rr * 2.1f); pin.close();
        Paint pp = new Paint(Paint.ANTI_ALIAS_FLAG); pp.setColor(Color.argb(alpha, 255, 90, 79));
        g.drawPath(pin, pp); pp.setColor(Color.argb(alpha, 255, 255, 255)); g.drawCircle(cx, cy, rr * 0.4f, pp);
        a.setColor(Color.argb(alpha, 255, 255, 255)); a.setShadowLayer(f1 * 0.3f, 0, 1, Color.argb(100, 0, 0, 0));
        g.drawText(title, px + ip, py + bh * 0.47f, a);
        b.setColor(Color.argb((int) (205 * alpha / 255f), 255, 255, 255));
        String t = t2;
        if (b.measureText(t) > w2) { while (t.length() > 1 && b.measureText(t + "…") > w2) t = t.substring(0, t.length() - 1); t += "…"; }
        g.drawText(t, px + ip, py + bh * 0.8f, b);
        return r;
    }
}
