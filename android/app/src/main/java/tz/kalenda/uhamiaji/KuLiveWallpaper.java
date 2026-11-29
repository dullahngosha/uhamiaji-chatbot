package tz.kalenda.uhamiaji;

import android.graphics.Path;
import android.app.WallpaperManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.service.wallpaper.WallpaperService;
import android.view.MotionEvent;
import android.view.SurfaceHolder;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Wallpaper inayosonga: picha ya mbuga inasogea taratibu (Ken Burns), juu yake kuna
 * mstari wa chapa, salamu, saa, tarehe, na vikumbusho hafifu. Ukigusa skrini vinakolea,
 * ukigusa kikumbusho au "Uliza Mr. HamaHama" app inafunguka hapo hapo.
 */
public class KuLiveWallpaper extends WallpaperService {
    static final String PREFS = "ku_live";

    @Override
    public Engine onCreateEngine() { return new KuEngine(); }

    static void saveData(Context c, String json) {
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("data", json).apply();
    }

    class KuEngine extends Engine implements SharedPreferences.OnSharedPreferenceChangeListener {
        final Handler h = new Handler(Looper.getMainLooper());
        final Runnable frame = this::draw;
        boolean visible;
        int W, H;
        JSONObject data = new JSONObject();
        Bitmap cur, prev; String curKey = ""; long fadeAt;
        long hotUntil;
        final List<RectF> hitR = new ArrayList<>();
        final List<String> hitA = new ArrayList<>();
        String curTitle = "", curArea = "", curBy = "";
        boolean downWasHot;

        final Paint bmpP = new Paint(Paint.FILTER_BITMAP_FLAG | Paint.ANTI_ALIAS_FLAG);
        final Paint txt = new Paint(Paint.ANTI_ALIAS_FLAG);
        final Paint box = new Paint(Paint.ANTI_ALIAS_FLAG);
        final Paint line = new Paint(Paint.ANTI_ALIAS_FLAG);
        final Typeface black = Typeface.create("sans-serif-black", Typeface.NORMAL);
        final Typeface bold = Typeface.create("sans-serif", Typeface.BOLD);
        final Typeface light = Typeface.create("sans-serif-light", Typeface.NORMAL);
        final Typeface reg = Typeface.create("sans-serif", Typeface.NORMAL);

        @Override
        public void onCreate(SurfaceHolder sh) {
            super.onCreate(sh);
            setTouchEventsEnabled(true);
            SharedPreferences sp = getSharedPreferences(PREFS, MODE_PRIVATE);
            sp.registerOnSharedPreferenceChangeListener(this);
            loadData();
        }

        @Override
        public void onDestroy() {
            h.removeCallbacks(frame);
            getSharedPreferences(PREFS, MODE_PRIVATE).unregisterOnSharedPreferenceChangeListener(this);
            super.onDestroy();
        }

        @Override
        public void onSharedPreferenceChanged(SharedPreferences sp, String key) { loadData(); if (visible) draw(); }

        void loadData() {
            try { data = new JSONObject(getSharedPreferences(PREFS, MODE_PRIVATE).getString("data", "{}")); }
            catch (Exception e) { data = new JSONObject(); }
        }

        @Override
        public void onVisibilityChanged(boolean v) {
            visible = v;
            if (v) { loadData(); draw(); } else h.removeCallbacks(frame);
        }

        @Override
        public void onSurfaceChanged(SurfaceHolder sh, int f, int w, int hh) {
            super.onSurfaceChanged(sh, f, w, hh);
            W = w; H = hh; curKey = ""; draw();
        }

        @Override
        public void onSurfaceDestroyed(SurfaceHolder sh) { visible = false; h.removeCallbacks(frame); super.onSurfaceDestroyed(sh); }

        @Override
        public void onOffsetsChanged(float xo, float yo, float xs, float ys, int xp, int yp) { wake(); }

        @Override
        public void onTouchEvent(MotionEvent e) {
            if (e.getActionMasked() == MotionEvent.ACTION_DOWN) { downWasHot = SystemClock.uptimeMillis() < hotUntil; wake(); }
        }

        @Override
        public Bundle onCommand(String action, int x, int y, int z, Bundle extras, boolean result) {
            if (WallpaperManager.COMMAND_TAP.equals(action)) {
                String a = hit(x, y);
                // kikumbusho kinafunguka tu kikiwa kimekolea (mguso wa kwanza unakikoleza)
                if (a != null && downWasHot) open(a);
                wake();
            }
            return null;
        }

        void wake() {
            hotUntil = SystemClock.uptimeMillis() + 4500;
            if (visible) { h.removeCallbacks(frame); draw(); }
        }

        String hit(float x, float y) {
            for (int i = 0; i < hitR.size(); i++) if (hitR.get(i).contains(x, y)) return hitA.get(i);
            return null;
        }

        void open(String a) {
            if (a.startsWith("map:")) {
                Intent m = new Intent(Intent.ACTION_VIEW, android.net.Uri.parse("https://www.google.com/maps/search/?api=1&query=" + android.net.Uri.encode(a.substring(4) + ", Tanzania")));
                m.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try { startActivity(m); } catch (Exception ignored) {}
                return;
            }
            Intent i = new Intent(KuLiveWallpaper.this, MainActivity.class);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            i.putExtra("ku_open", a);
            try { startActivity(i); } catch (Exception ignored) {}
        }

        /* ---------- picha ---------- */
        void ensurePhoto() {
            JSONArray parks = data.optJSONArray("parks");
            int n = parks == null ? 0 : parks.length();
            long slotMs = Math.max(10_000L, data.optLong("slotMs", 1_800_000L));
            long slot = System.currentTimeMillis() / slotMs;
            if (n == 0) {
                // bado app haijatuma data: tumia orodha ya wallpaper tuli kama ipo
                try { parks = new JSONArray(getSharedPreferences(WallpaperWorker.PREFS, MODE_PRIVATE).getString("items", "[]")); n = parks.length(); }
                catch (Exception e) { n = 0; }
            }
            if (n == 0) return;
            for (int k = 0; k < n; k++) {
                JSONObject p = parks.optJSONObject((int) ((slot + k) % n));
                if (p == null) continue;
                String f = p.optString("f"), key = slot + ":" + f + ":" + W + "x" + H;
                if (key.equals(curKey)) return;
                Bitmap b = loadScaled("public/img/parks/" + f + ".jpg");
                if (b == null) continue;
                if (prev != null && prev != cur) prev.recycle();
                prev = cur; cur = b; curKey = key; fadeAt = SystemClock.uptimeMillis();
                curTitle = p.optString("title", p.optString("t", "")); curArea = p.optString("area", p.optString("a", "")); curBy = p.optString("by", "");
                return;
            }
        }

        Bitmap loadScaled(String path) {
            try {
                BitmapFactory.Options o = new BitmapFactory.Options(); o.inJustDecodeBounds = true;
                try (InputStream in = getAssets().open(path)) { BitmapFactory.decodeStream(in, null, o); }
                int need = (int) (Math.max(W, H) * 1.2f), s = 1;
                while (Math.max(o.outWidth, o.outHeight) / (s * 2) >= need) s *= 2;
                BitmapFactory.Options o2 = new BitmapFactory.Options(); o2.inSampleSize = s;
                try (InputStream in = getAssets().open(path)) { return BitmapFactory.decodeStream(in, null, o2); }
            } catch (Exception e) { return null; }
        }

        void drawPhoto(Canvas c, Bitmap b, int alpha) {
            if (b == null) return;
            double t = (SystemClock.uptimeMillis() % 140_000L) / 140_000.0 * Math.PI * 2;
            float base = Math.max((float) W / b.getWidth(), (float) H / b.getHeight());
            float z = base * (1.08f + 0.05f * (float) Math.sin(t));
            float dx = (float) (W * 0.018 * Math.sin(t * 0.5)), dy = (float) (H * 0.01 * Math.cos(t * 0.5));
            Matrix m = new Matrix();
            m.postScale(z, z);
            m.postTranslate((W - b.getWidth() * z) / 2f + dx, (H - b.getHeight() * z) / 2f + dy);
            bmpP.setAlpha(alpha);
            c.drawBitmap(b, m, bmpP);
        }

        /* ---------- mchoro ---------- */
        void draw() {
            if (W == 0 || H == 0) return;
            ensurePhoto();
            SurfaceHolder sh = getSurfaceHolder();
            Canvas c = null;
            try {
                c = sh.lockCanvas();
                if (c == null) return;
                c.drawColor(Color.rgb(12, 60, 70));
                long since = SystemClock.uptimeMillis() - fadeAt;
                if (prev != null && since < 1600) drawPhoto(c, prev, 255);
                drawPhoto(c, cur, prev != null && since < 1600 ? (int) (255 * since / 1600f) : 255);
                drawBirds(c);
                drawOverlay(c);
            } catch (Exception ignored) {
            } finally {
                if (c != null) try { sh.unlockCanvasAndPost(c); } catch (Exception ignored) {}
            }
            h.removeCallbacks(frame);
            if (visible) h.postDelayed(frame, 1000 / 12);
        }

        /** Kundi la ndege wanaoruka angani bila kusimama */
        final Paint bird = new Paint(Paint.ANTI_ALIAS_FLAG);
        final android.graphics.Path bp = new android.graphics.Path();
        void drawBirds(Canvas c) {
            float u = Math.min(W, H) / 100f;
            bird.setStyle(Paint.Style.STROKE); bird.setStrokeCap(Paint.Cap.ROUND); bird.setStrokeJoin(Paint.Join.ROUND);
            bird.setColor(Color.argb(190, 22, 26, 30));
            double t = SystemClock.uptimeMillis() / 1000.0;
            float[][] flock = {{0, .0f, .0f, 1f}, {.7f, -3.2f, 2.4f, .8f}, {1.3f, 3.6f, 3.4f, .85f}, {2.1f, -6.4f, 5.6f, .7f}, {2.7f, 7.0f, 6.0f, .72f}};
            double period = 46.0, prog = (t % period) / period;
            float baseX = (float) (-W * 0.15 + prog * W * 1.3), baseY = (H >= W ? H * 0.065f : H * 0.1f) + (float) Math.sin(t * 0.21) * u * 2.4f;
            for (float[] b : flock) {
                float s = u * 2.2f * b[3], x = baseX - b[1] * u * 2.2f - Math.abs(b[1]) * u * 1.4f, y = baseY + b[2] * u * 1.6f + (float) Math.sin(t * 1.3 + b[0]) * u * 0.6f;
                float flap = (float) Math.sin(t * 7.5 + b[0] * 2.1);
                bird.setStrokeWidth(Math.max(1.5f, s * 0.16f));
                bp.reset();
                bp.moveTo(x - s, y - s * 0.25f - flap * s * 0.55f);
                bp.quadTo(x - s * 0.45f, y - s * 0.5f - flap * s * 0.3f, x, y);
                bp.quadTo(x + s * 0.45f, y - s * 0.5f - flap * s * 0.3f, x + s, y - s * 0.25f - flap * s * 0.55f);
                c.drawPath(bp, bird);
            }
        }

        void drawOverlay(Canvas c) {
            boolean portrait = H >= W;
            float u = Math.min(W, H) / 100f;
            // kivuli laini upande wa maandishi
            box.setShader(portrait
                ? new LinearGradient(0, 0, 0, H * 0.62f, Color.argb(120, 4, 14, 24), Color.argb(0, 4, 14, 24), Shader.TileMode.CLAMP)
                : new LinearGradient(0, 0, W * 0.62f, 0, Color.argb(115, 4, 14, 24), Color.argb(0, 4, 14, 24), Shader.TileMode.CLAMP));
            c.drawRect(0, 0, W, H, box);
            box.setShader(null);

            float x = portrait ? W * 0.07f : W * 0.06f, y = portrait ? H * 0.16f : H * 0.24f;
            txt.setShadowLayer(u * 1.4f, 0, u * 0.3f, Color.argb(110, 0, 0, 0));

            // mstari wa chapa: bendera + MJUE JIRANI YAKO · LINDA TAIFA LAKO
            float bw = u * 11, bh = u * 0.9f;
            float[][] seg = {{0, .38f}, {.38f, .44f}, {.44f, .56f}, {.56f, .62f}, {.62f, 1}};
            int[] col = {Color.rgb(30, 181, 58), Color.rgb(252, 209, 22), Color.rgb(17, 17, 17), Color.rgb(252, 209, 22), Color.rgb(0, 163, 221)};
            for (int i = 0; i < 5; i++) { line.setColor(col[i]); c.drawRect(x + bw * seg[i][0], y - bh, x + bw * seg[i][1], y, line); }
            txt.setColor(Color.WHITE); txt.setTypeface(bold); txt.setTextSize(u * 2.7f);
            txt.setLetterSpacing(0.28f);
            c.drawText("MJUE JIRANI YAKO · LINDA TAIFA LAKO", x + bw + u * 2.4f, y + u * 0.45f, txt);
            txt.setLetterSpacing(0);

            Calendar now = Calendar.getInstance();
            int hr = now.get(Calendar.HOUR_OF_DAY), mi = now.get(Calendar.MINUTE), se = now.get(Calendar.SECOND);
            String name = data.optString("name", "");
            txt.setTypeface(light); txt.setTextSize(u * 4.6f); txt.setColor(Color.argb(240, 255, 255, 255));
            y += u * 9;
            c.drawText(greeting(hr) + (name.isEmpty() ? "" : ", " + name), x, y, txt);

            boolean h24 = data.optBoolean("h24", true);
            String ap = h24 ? "" : (hr < 12 ? "AM" : "PM");
            int hh = h24 ? hr : (hr % 12 == 0 ? 12 : hr % 12);
            String t = (h24 ? two(hh) : String.valueOf(hh)) + ":" + two(mi);
            float cs = portrait ? W * 0.27f : H * 0.24f;
            txt.setTypeface(black); txt.setTextSize(cs); txt.setColor(Color.WHITE); txt.setLetterSpacing(-0.03f);
            y += cs * 0.92f;
            c.drawText(t, x - cs * 0.03f, y, txt);
            float tw = txt.measureText(t);
            txt.setLetterSpacing(0);
            txt.setTextSize(cs * 0.24f); txt.setColor(Color.rgb(255, 216, 77));
            c.drawText(two(se), x + tw + cs * 0.04f, y - cs * 0.5f, txt);
            if (!ap.isEmpty()) { txt.setTextSize(cs * 0.16f); txt.setColor(Color.argb(210, 255, 255, 255)); c.drawText(ap, x + tw + cs * 0.06f, y - cs * 0.22f, txt); }

            txt.setTypeface(bold); txt.setTextSize(portrait ? u * 6.2f : u * 4.4f); txt.setColor(Color.WHITE);
            y += u * 9;
            c.drawText(date(now), x, y, txt);

            // vikumbusho hafifu, vinakolea ukigusa skrini
            boolean hot = SystemClock.uptimeMillis() < hotUntil;
            float a = hot ? 1f : 0.24f;
            hitR.clear(); hitA.clear();
            float rw = portrait ? W - x * 2 : Math.min(W * 0.36f, u * 90), rh = u * 9.2f, r = u * 2.6f;
            y += u * 6;
            JSONArray items = data.optJSONArray("items");
            int n = items == null ? 0 : Math.min(3, items.length());
            for (int i = 0; i < n; i++) {
                JSONObject it = items.optJSONObject(i);
                if (it == null) continue;
                RectF rr = new RectF(x, y, x + rw, y + rh);
                box.setColor(Color.argb((int) ((hot ? 110 : 40) * a + 20), 10, 30, 40));
                c.drawRoundRect(rr, r, r, box);
                line.setStyle(Paint.Style.STROKE); line.setStrokeWidth(Math.max(1, u * 0.2f));
                line.setColor(Color.argb((int) (255 * (hot ? 0.4f : 0.16f)), 255, 255, 255));
                c.drawRoundRect(rr, r, r, line); line.setStyle(Paint.Style.FILL);
                txt.setShadowLayer(0, 0, 0, 0);
                txt.setTypeface(hot ? bold : reg); txt.setTextSize(u * 3.3f);
                txt.setColor(Color.argb((int) (255 * a), 255, 226, 77));
                String when = it.optString("when"), title = it.optString("title");
                c.drawText(when, rr.left + u * 3.4f, rr.centerY() + u * 1.15f, txt);
                float wx = rr.left + u * 3.4f + Math.max(txt.measureText(when) + u * 3, u * 22);
                txt.setColor(Color.argb((int) (255 * a), 255, 255, 255));
                c.drawText(clip(title, rr.right - wx - u * 3), wx, rr.centerY() + u * 1.15f, txt);
                hitR.add(rr); hitA.add("item:" + it.optString("id"));
                y += rh + u * 1.6f;
            }
            // Uliza Mr. HamaHama
            txt.setTypeface(hot ? bold : reg); txt.setTextSize(u * 3.3f);
            String chip = "Uliza Mr. HamaHama";
            float cw = txt.measureText(chip) + u * 8;
            RectF cr = new RectF(x, y + u * 0.6f, x + cw, y + u * 0.6f + rh);
            box.setColor(Color.argb((int) ((hot ? 110 : 40) * a + 20), 10, 30, 40));
            c.drawRoundRect(cr, rh / 2, rh / 2, box);
            line.setColor(Color.argb((int) (255 * a), 255, 216, 77));
            c.drawCircle(cr.left + u * 3.2f, cr.centerY(), u * 1.2f, line);
            txt.setColor(Color.argb((int) (255 * a), 255, 255, 255));
            c.drawText(chip, cr.left + u * 6, cr.centerY() + u * 1.15f, txt);
            hitR.add(cr); hitA.add("hamahama");
            RectF pr = WallpaperWorker.drawPlace(c, W, H, u, curTitle, curArea, curBy, 255);
            if (pr != null) { hitR.add(pr); hitA.add("map:" + curTitle); }
            drawMade(c, u);
        }

        // sahihi ndogo chini kulia: Made with [moyo] Love by Ngosha Multimedia
        void drawMade(Canvas c, float u) {
            float ts = Math.max(u * 2.3f, 18f);
            txt.setTypeface(reg); txt.setLetterSpacing(0.03f);
            txt.setTextSize(ts);
            txt.setColor(Color.argb(170, 255, 255, 255));
            txt.setShadowLayer(ts * 0.4f, 0, 1, Color.argb(120, 0, 0, 0));
            String a1 = "Made with ", a2 = " Love by ", a3 = "Ngosha Multimedia";
            float hw = ts * 0.9f;
            txt.setTypeface(bold);
            float w3 = txt.measureText(a3);
            txt.setTypeface(reg);
            float total = txt.measureText(a1) + hw + txt.measureText(a2) + w3;
            float xr = W - u * 3.2f - total, yb = H - Math.max(u * 3.2f, 28f);
            c.drawText(a1, xr, yb, txt); xr += txt.measureText(a1);
            float s = 0.5f + 0.5f * (float) Math.max(0, Math.sin(SystemClock.uptimeMillis() / 380.0));
            float r = hw * (0.42f + 0.06f * s), cx = xr + hw / 2f, cy = yb - ts * 0.36f;
            Path h = new Path();
            h.moveTo(cx, cy + r);
            h.cubicTo(cx - r * 2.1f, cy - r * 0.2f, cx - r * 0.9f, cy - r * 1.7f, cx, cy - r * 0.55f);
            h.cubicTo(cx + r * 0.9f, cy - r * 1.7f, cx + r * 2.1f, cy - r * 0.2f, cx, cy + r);
            line.setColor(Color.rgb(229, 72, 77));
            c.drawPath(h, line);
            xr += hw;
            c.drawText(a2, xr, yb, txt); xr += txt.measureText(a2);
            txt.setColor(Color.argb(220, 255, 255, 255));
            txt.setTypeface(bold);
            c.drawText(a3, xr, yb, txt);
            txt.setLetterSpacing(0f);
        }

        String clip(String s, float max) {
            if (txt.measureText(s) <= max) return s;
            while (s.length() > 1 && txt.measureText(s + "…") > max) s = s.substring(0, s.length() - 1);
            return s + "…";
        }

        String two(int v) { return v < 10 ? "0" + v : String.valueOf(v); }

        String greeting(int hr) {
            JSONArray g = data.optJSONArray("greetings");
            if (g == null || g.length() == 0) return hr < 12 ? "Habari za asubuhi" : hr < 16 ? "Habari za mchana" : hr < 19 ? "Habari za jioni" : "Usiku mwema";
            String out = g.optJSONArray(0).optString(1);
            for (int i = 0; i < g.length(); i++) { JSONArray p = g.optJSONArray(i); if (p != null && hr >= p.optInt(0)) out = p.optString(1); }
            return out;
        }

        String date(Calendar d) {
            JSONArray days = data.optJSONArray("days"), months = data.optJSONArray("months");
            String[] dd = {"Jumapili", "Jumatatu", "Jumanne", "Jumatano", "Alhamisi", "Ijumaa", "Jumamosi"};
            String[] mm = {"Januari", "Februari", "Machi", "Aprili", "Mei", "Juni", "Julai", "Agosti", "Septemba", "Oktoba", "Novemba", "Desemba"};
            int wd = d.get(Calendar.DAY_OF_WEEK) - 1, mo = d.get(Calendar.MONTH);
            String day = days != null && days.length() == 7 ? days.optString(wd) : dd[wd];
            String mon = months != null && months.length() == 12 ? months.optString(mo) : mm[mo];
            return day + ", " + d.get(Calendar.DAY_OF_MONTH) + " " + mon + " " + d.get(Calendar.YEAR);
        }
    }
}
