package co.cucuta.busetas;

import android.app.Activity;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import android.widget.Toast;
import java.util.Locale;
import android.webkit.WebView;
import android.webkit.WebChromeClient;

public class MainActivity extends Activity {
    private WebView screen;
    private TextToSpeech voice;
    private boolean speechReady;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(0xff0e1319);
        getWindow().setNavigationBarColor(0xff151b23);
        screen = new WebView(this);
        screen.setWebChromeClient(new WebChromeClient());
        screen.setBackgroundColor(0xff0e1319);
        screen.getSettings().setJavaScriptEnabled(true);
        screen.getSettings().setDomStorageEnabled(true);
        screen.getSettings().setAllowContentAccess(false);
        screen.getSettings().setBlockNetworkLoads(true);
        voice = new TextToSpeech(this, result -> runOnUiThread(() -> {
            if (voice == null || result != TextToSpeech.SUCCESS) return;
            int language = voice.setLanguage(new Locale("es", "CO"));
            if (language < TextToSpeech.LANG_AVAILABLE) {
                language = voice.setLanguage(new Locale("es"));
            }
            speechReady = language >= TextToSpeech.LANG_AVAILABLE;
        }));
        screen.addJavascriptInterface(new VoiceControls(), "BusetasVoice");
        setContentView(screen);
        if (state == null || screen.restoreState(state) == null) {
            screen.loadUrl("file:///android_asset/index.html");
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        screen.saveState(state);
        super.onSaveInstanceState(state);
    }

    private class VoiceControls {
        @JavascriptInterface
        public void speak(String message) {
            if (message == null || message.length() > 2000) return;
            runOnUiThread(() -> {
                if (speechReady && voice != null) {
                    voice.speak(message, TextToSpeech.QUEUE_FLUSH, null, "busetas");
                } else {
                    Toast.makeText(MainActivity.this, "Activa una voz en español o usa TalkBack.",
                            Toast.LENGTH_LONG).show();
                }
            });
        }

        @JavascriptInterface
        public void stop() {
            runOnUiThread(() -> { if (voice != null) voice.stop(); });
        }
    }

    @Override
    protected void onDestroy() {
        if (voice != null) {
            voice.shutdown();
            voice = null;
        }
        screen.removeJavascriptInterface("BusetasVoice");
        screen.destroy();
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        if (screen.canGoBack()) {
            screen.goBack();
        } else {
            super.onBackPressed();
        }
    }
}