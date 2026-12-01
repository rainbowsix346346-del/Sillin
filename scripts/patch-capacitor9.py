#!/usr/bin/env python3
"""Patch Capacitor 9 generated gradle files:
1. capacitor-filesystem plugin: apply kotlin-android plugin (template omits it).
2. capacitor-cordova-android-plugins: define cdvPluginPostBuildExtras (template omits it).
Run after `npm install` and `npx cap sync android`.
"""
import glob
import sys

FIXED = 0

fs_path = "node_modules/@capacitor/filesystem/android/build.gradle"
try:
    s = open(fs_path).read()
    if "org.jetbrains.kotlin.android" not in s:
        s = s.replace(
            "apply plugin: 'com.android.library'",
            "apply plugin: 'com.android.library'\n"
            "apply plugin: 'org.jetbrains.kotlin.android'",
        )
        s = s.replace(
            "classpath 'com.android.tools.build:gradle:",
            "classpath 'org.jetbrains.kotlin:kotlin-gradle-plugin:2.2.20'\n"
            "        classpath 'com.android.tools.build:gradle:",
            1,
        )
        open(fs_path, "w").write(s)
        print("patched:", fs_path)
        FIXED += 1
    else:
        print("already patched:", fs_path)
except FileNotFoundError:
    print("skip (missing):", fs_path)

cvp_glob = glob.glob("android/capacitor-cordova-android-plugins/build.gradle")
for p in cvp_glob:
    s = open(p).read()
    if "def cdvPluginPostBuildExtras" not in s and "cdvPluginPostBuildExtras" in s:
        s = s.replace(
            "for (def func : cdvPluginPostBuildExtras)",
            "def cdvPluginPostBuildExtras = []\nfor (def func : cdvPluginPostBuildExtras)",
        )
        open(p, "w").write(s)
        print("patched:", p)
        FIXED += 1
    else:
        print("ok:", p)

sys.exit(0)
