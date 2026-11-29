package tz.kalenda.uhamiaji;

import android.content.Intent;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    /** Kitendo kutoka wallpaper inayosonga, kinachukuliwa na app kupitia KuSaver.takeLaunch() */
    static volatile String pendingOpen;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(KuSaverPlugin.class);
        super.onCreate(savedInstanceState);
        keep(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        keep(intent);
    }

    private void keep(Intent i) {
        if (i == null) return;
        String a = i.getStringExtra("ku_open");
        if (a != null && !a.isEmpty()) { pendingOpen = a; i.removeExtra("ku_open"); }
    }
}
