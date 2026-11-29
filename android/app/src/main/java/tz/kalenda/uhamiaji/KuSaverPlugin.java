package tz.kalenda.uhamiaji;

import android.content.Intent;
import android.provider.Settings;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Inafungua mipangilio ya Screen saver (Daydream) ya Android ili mtumiaji achague Kalenda ya Uhamiaji. */
@CapacitorPlugin(name = "KuSaver")
public class KuSaverPlugin extends Plugin {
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
}
