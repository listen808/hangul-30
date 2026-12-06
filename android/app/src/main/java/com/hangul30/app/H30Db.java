package com.hangul30.app;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import android.webkit.JavascriptInterface;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Iterator;

/**
 * 本地 SQLite 进度库：七张表，schema=1。
 * Web 内核仍以 localStorage 为主，save() 时同步一份到 SQLite；
 * localStorage 为空时可用 loadProgress() 从 SQLite 恢复。
 */
public class H30Db {
    public static final int SCHEMA = 1;
    private final DbHelper helper;

    public H30Db(Context context) {
        helper = new DbHelper(context.getApplicationContext());
    }

    private static class DbHelper extends SQLiteOpenHelper {
        DbHelper(Context context) {
            super(context, "hangul30.db", null, SCHEMA);
        }

        @Override
        public void onCreate(SQLiteDatabase db) {
            db.execSQL("CREATE TABLE meta(key TEXT PRIMARY KEY, value TEXT)");
            db.execSQL("CREATE TABLE card_state(card_id TEXT PRIMARY KEY, state TEXT, due TEXT, stability REAL, difficulty REAL, reps INTEGER, lapses INTEGER, last_review TEXT)");
            db.execSQL("CREATE TABLE session(date TEXT PRIMARY KEY, minutes INTEGER, new_cards INTEGER, reviews INTEGER, speaking INTEGER, device TEXT)");
            db.execSQL("CREATE TABLE checkpoint(key TEXT PRIMARY KEY, value REAL, note TEXT, created_at TEXT)");
            db.execSQL("CREATE TABLE mistake(card_id TEXT PRIMARY KEY, count INTEGER, last TEXT)");
            db.execSQL("CREATE TABLE recording(id TEXT PRIMARY KEY, task TEXT, path TEXT, duration REAL, score_fluency INTEGER, score_linking INTEGER, score_intonation INTEGER, score_accuracy INTEGER, created_at TEXT)");
            db.execSQL("CREATE TABLE external_ref(id TEXT PRIMARY KEY, platform TEXT, creator TEXT, url TEXT, title TEXT, learned TEXT, tag TEXT, day INTEGER, created_at TEXT)");
            db.execSQL("INSERT OR REPLACE INTO meta(key,value) VALUES('schema','1')");
        }

        @Override
        public void onUpgrade(SQLiteDatabase db, int oldVersion, int newVersion) {
            // schema 只增不减；当前只有 v1，后续升级在这里按版本补列/补表。
        }
    }

    @JavascriptInterface
    public int schemaVersion() {
        return SCHEMA;
    }

    @JavascriptInterface
    public String loadProgress() {
        SQLiteDatabase db = helper.getReadableDatabase();
        Cursor c = db.query("meta", new String[]{"value"}, "key=?", new String[]{"progress_json"}, null, null, null);
        try {
            return c.moveToFirst() ? c.getString(0) : "";
        } finally {
            c.close();
        }
    }

    @JavascriptInterface
    public String tableCounts() {
        SQLiteDatabase db = helper.getReadableDatabase();
        JSONObject out = new JSONObject();
        String[] tables = {"meta", "card_state", "session", "checkpoint", "mistake", "recording", "external_ref"};
        try {
            out.put("schema", SCHEMA);
            for (String table : tables) {
                Cursor c = db.rawQuery("SELECT COUNT(*) FROM " + table, null);
                try {
                    out.put(table, c.moveToFirst() ? c.getLong(0) : 0);
                } finally {
                    c.close();
                }
            }
            Cursor c = db.query("meta", new String[]{"value"}, "key=?", new String[]{"progress_json"}, null, null, null);
            try {
                out.put("progressBytes", c.moveToFirst() ? c.getString(0).length() : 0);
            } finally {
                c.close();
            }
            return out.toString();
        } catch (Exception e) {
            return "{\"error\":\"" + e.getMessage().replace("\"", "'") + "\"}";
        }
    }

    @JavascriptInterface
    public String selftest() {
        try {
            SQLiteDatabase db = helper.getWritableDatabase();
            String nonce = String.valueOf(System.currentTimeMillis());
            upsertMeta(db, "selftest_nonce", nonce);
            Cursor c = db.query("meta", new String[]{"value"}, "key=?", new String[]{"selftest_nonce"}, null, null, null);
            String read;
            try {
                read = c.moveToFirst() ? c.getString(0) : "";
            } finally {
                c.close();
            }
            JSONObject out = new JSONObject(tableCounts());
            out.put("ok", nonce.equals(read));
            out.put("writeRead", nonce.equals(read));
            out.put("selftestAt", new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSSZ", java.util.Locale.US).format(new java.util.Date()));
            return out.toString();
        } catch (Exception e) {
            return "{\"error\":\"" + e.getMessage().replace("\"", "'") + "\",\"ok\":false}";
        }
    }

    @JavascriptInterface
    public String saveProgress(String json) {
        try {
            JSONObject p = new JSONObject(json == null ? "{}" : json);
            SQLiteDatabase db = helper.getWritableDatabase();
            db.beginTransaction();
            try {
                db.delete("card_state", null, null);
                db.delete("session", null, null);
                db.delete("checkpoint", null, null);
                db.delete("mistake", null, null);
                db.delete("recording", null, null);
                db.delete("external_ref", null, null);

                upsertMeta(db, "progress_json", json);
                upsertMeta(db, "schema", String.valueOf(SCHEMA));
                upsertMeta(db, "startDate", optString(p, "startDate"));
                upsertMeta(db, "updatedAt", new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSSZ", java.util.Locale.US).format(new java.util.Date()));

                JSONObject seen = p.optJSONObject("seen");
                if (seen != null) {
                    Iterator<String> keys = seen.keys();
                    while (keys.hasNext()) {
                        String id = keys.next();
                        JSONObject s = seen.optJSONObject(id);
                        if (s == null) continue;
                        ContentValues v = new ContentValues();
                        v.put("card_id", id);
                        v.put("state", stateName(s.optInt("state", 0)));
                        v.put("due", optString(s, "due"));
                        v.put("stability", optDouble(s, "stability"));
                        v.put("difficulty", optDouble(s, "difficulty"));
                        v.put("reps", s.optInt("reps", 0));
                        v.put("lapses", s.optInt("lapses", 0));
                        v.put("last_review", optString(s, "last_review"));
                        db.insertWithOnConflict("card_state", null, v, SQLiteDatabase.CONFLICT_REPLACE);
                        if (s.optInt("lapses", 0) > 0) {
                            ContentValues m = new ContentValues();
                            m.put("card_id", id);
                            m.put("count", s.optInt("lapses", 0));
                            m.put("last", optString(s, "last_review"));
                            db.insertWithOnConflict("mistake", null, m, SQLiteDatabase.CONFLICT_REPLACE);
                        }
                    }
                }

                JSONObject log = p.optJSONObject("log");
                if (log != null) {
                    Iterator<String> keys = log.keys();
                    while (keys.hasNext()) {
                        String date = keys.next();
                        JSONObject l = log.optJSONObject(date);
                        if (l == null) continue;
                        ContentValues v = new ContentValues();
                        v.put("date", date);
                        v.put("minutes", 0);
                        v.put("new_cards", l.optInt("new", 0));
                        v.put("reviews", l.optInt("n", 0));
                        v.put("speaking", 0);
                        v.put("device", "android");
                        db.insertWithOnConflict("session", null, v, SQLiteDatabase.CONFLICT_REPLACE);
                    }
                }

                JSONObject cps = p.optJSONObject("checkpoints");
                if (cps != null) {
                    Iterator<String> keys = cps.keys();
                    while (keys.hasNext()) {
                        String key = keys.next();
                        JSONObject cp = cps.optJSONObject(key);
                        if (cp == null) continue;
                        JSONObject read = cp.optJSONObject("read");
                        ContentValues v = new ContentValues();
                        v.put("key", "D" + key);
                        v.put("value", read != null ? read.optDouble("accuracy", 0) : cp.optDouble("rateAvg", 0));
                        v.put("note", cp.toString());
                        v.put("created_at", optString(cp, "at"));
                        db.insertWithOnConflict("checkpoint", null, v, SQLiteDatabase.CONFLICT_REPLACE);
                    }
                }

                JSONArray refs = p.optJSONObject("library") != null ? p.optJSONObject("library").optJSONArray("refs") : null;
                if (refs != null) {
                    for (int i = 0; i < refs.length(); i++) {
                        JSONObject r = refs.optJSONObject(i);
                        if (r == null) continue;
                        ContentValues v = new ContentValues();
                        v.put("id", optString(r, "id"));
                        v.put("platform", optString(r, "platform"));
                        v.put("creator", optString(r, "creator"));
                        v.put("url", optString(r, "url"));
                        v.put("title", optString(r, "title"));
                        v.put("learned", joinLines(r.optJSONArray("learned")));
                        v.put("tag", optString(r, "tag"));
                        v.put("day", r.optInt("day", 1));
                        v.put("created_at", optString(r, "createdAt"));
                        db.insertWithOnConflict("external_ref", null, v, SQLiteDatabase.CONFLICT_REPLACE);
                    }
                }

                JSONObject intro = p.optJSONObject("intro");
                JSONArray attempts = intro != null ? intro.optJSONArray("attempts") : null;
                if (attempts != null) {
                    for (int i = 0; i < attempts.length(); i++) {
                        JSONObject a = attempts.optJSONObject(i);
                        if (a == null) continue;
                        ContentValues v = new ContentValues();
                        v.put("id", optString(a, "id"));
                        v.put("task", optString(a, "task"));
                        v.put("path", "");
                        v.put("duration", a.optDouble("duration", 0));
                        v.putNull("score_fluency");
                        v.putNull("score_linking");
                        v.putNull("score_intonation");
                        v.putNull("score_accuracy");
                        v.put("created_at", optString(a, "at"));
                        db.insertWithOnConflict("recording", null, v, SQLiteDatabase.CONFLICT_REPLACE);
                    }
                }

                JSONObject oral = p.optJSONObject("oral");
                JSONArray oralAttempts = oral != null ? oral.optJSONArray("attempts") : null;
                if (oralAttempts != null) {
                    for (int i = 0; i < oralAttempts.length(); i++) {
                        JSONObject a = oralAttempts.optJSONObject(i);
                        if (a == null) continue;
                        ContentValues v = new ContentValues();
                        v.put("id", optString(a, "id"));
                        v.put("task", optString(a, "task"));
                        v.put("path", "");
                        v.put("duration", a.optDouble("duration", 0));
                        v.putNull("score_fluency");
                        v.putNull("score_linking");
                        v.putNull("score_intonation");
                        v.putNull("score_accuracy");
                        v.put("created_at", optString(a, "at"));
                        db.insertWithOnConflict("recording", null, v, SQLiteDatabase.CONFLICT_REPLACE);
                    }
                }

                JSONArray recordings = p.optJSONArray("recordings");
                if (recordings != null) {
                    for (int i = 0; i < recordings.length(); i++) {
                        JSONObject c = recordings.optJSONObject(i);
                        if (c == null) continue;
                        ContentValues v = new ContentValues();
                        v.put("id", optString(c, "id"));
                        v.put("task", optString(c, "task"));
                        v.put("path", "");
                        v.put("duration", c.optDouble("duration", 0));
                        v.putNull("score_fluency");
                        v.putNull("score_linking");
                        v.putNull("score_intonation");
                        v.putNull("score_accuracy");
                        v.put("created_at", optString(c, "createdAt"));
                        db.insertWithOnConflict("recording", null, v, SQLiteDatabase.CONFLICT_REPLACE);
                    }
                }

                db.setTransactionSuccessful();
                return "ok";
            } finally {
                db.endTransaction();
            }
        } catch (Exception e) {
            return "err:" + e.getMessage();
        }
    }

    private static void upsertMeta(SQLiteDatabase db, String key, String value) {
        ContentValues v = new ContentValues();
        v.put("key", key);
        v.put("value", value == null ? "" : value);
        db.insertWithOnConflict("meta", null, v, SQLiteDatabase.CONFLICT_REPLACE);
    }

    private static String stateName(int state) {
        switch (state) {
            case 0: return "new";
            case 1: return "learning";
            case 3: return "relearning";
            default: return "review";
        }
    }

    private static String optString(JSONObject o, String key) {
        if (o == null || o.isNull(key)) return null;
        return o.optString(key, null);
    }

    private static Double optDouble(JSONObject o, String key) {
        if (o == null || o.isNull(key)) return null;
        return o.optDouble(key, 0);
    }

    private static String joinLines(JSONArray arr) {
        if (arr == null) return "";
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < arr.length(); i++) {
            if (i > 0) sb.append('\n');
            sb.append(arr.optString(i, ""));
        }
        return sb.toString();
    }
}
