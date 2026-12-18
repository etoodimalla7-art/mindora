package com.mindora.app;

import android.content.SharedPreferences;
import android.os.Bundle;
import android.util.Log;
import com.getcapacitor.BridgeActivity;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        installNativeCrashHandler();
        registerPlugin(MindoraRuntimePlugin.class);
        super.onCreate(savedInstanceState);
    }

    private void installNativeCrashHandler() {
        final Thread.UncaughtExceptionHandler previousHandler = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((thread, throwable) -> {
            try {
                String timestamp = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSSZ", Locale.US)
                    .format(new Date());
                String trace = Log.getStackTraceString(throwable);

                JSONObject payload = new JSONObject();
                payload.put("timestamp", timestamp);
                payload.put("thread", thread != null ? thread.getName() : "unknown");
                payload.put("message", throwable != null ? String.valueOf(throwable.getMessage()) : "Native crash");
                payload.put("stack", trace != null && trace.length() > 3500 ? trace.substring(0, 3500) : trace);

                SharedPreferences prefs = getApplicationContext()
                    .getSharedPreferences(MindoraRuntimePlugin.PREFS_NAME, MODE_PRIVATE);
                prefs.edit().putString(MindoraRuntimePlugin.NATIVE_CRASH_KEY, payload.toString()).commit();

                File logFile = new File(getApplicationContext().getFilesDir(), "mindora-native-crash.log");
                try (FileOutputStream fos = new FileOutputStream(logFile, false)) {
                    fos.write((timestamp + "\n" + trace + "\n").getBytes(StandardCharsets.UTF_8));
                }
            } catch (Throwable ignored) {
                // Never mask original exception if logging fails
            }
            if (previousHandler != null) {
                previousHandler.uncaughtException(thread, throwable);
            }
        });
    }
}
