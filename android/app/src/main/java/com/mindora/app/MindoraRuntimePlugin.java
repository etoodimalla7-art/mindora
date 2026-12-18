package com.mindora.app;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "MindoraRuntime")
public class MindoraRuntimePlugin extends Plugin {

    public static final String PREFS_NAME = "CapacitorStorage";
    public static final String NATIVE_CRASH_KEY = "mindora_native_last_crash_v1";

    @PluginMethod
    public void getCapabilities(PluginCall call) {
        Context ctx = getContext();
        boolean firebaseConfigured = false;
        String lastNativeCrash = null;

        try {
            int googleAppIdRes = ctx.getResources().getIdentifier(
                "google_app_id",
                "string",
                ctx.getPackageName()
            );
            if (googleAppIdRes != 0) {
                String appId = ctx.getString(googleAppIdRes);
                firebaseConfigured = appId != null && !appId.trim().isEmpty();
            }
        } catch (Throwable ignored) {
            firebaseConfigured = false;
        }

        try {
            SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            lastNativeCrash = prefs.getString(NATIVE_CRASH_KEY, null);
        } catch (Throwable ignored) {
            lastNativeCrash = null;
        }

        JSObject ret = new JSObject();
        ret.put("firebaseConfigured", firebaseConfigured);
        if (lastNativeCrash != null && !lastNativeCrash.isEmpty()) {
            ret.put("lastNativeCrash", lastNativeCrash);
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void clearNativeCrash(PluginCall call) {
        try {
            SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit().remove(NATIVE_CRASH_KEY).apply();
        } catch (Throwable ignored) {
            // Safe ignore
        }
        call.resolve();
    }
}
