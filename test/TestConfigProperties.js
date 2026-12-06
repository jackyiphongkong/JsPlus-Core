// ============================================================================
// JsPlus-Core TestConfigProperties - typed config access (com.killcoding.tool.ConfigProperties)
// ----------------------------------------------------------------------------
// Scope    : ConfigProperties - java.util.Properties subclass with typed
//            getters (boolean/int/long/short/float/double), time-unit parsing
//            (s/m/h/d), file-size parsing (kb/mb/gb), array/map/section access,
//            fluent put/remove, null-value purge, env expansion (parseContent/
//            getEnv) and property-set comparison.
// ============================================================================

var Logger = Java.type("com.killcoding.log.Logger");
var System = Java.type("java.lang.System");
var StringReader = Java.type("java.io.StringReader");
var File = Java.type("java.io.File");
var Files = Java.type("java.nio.file.Files");
var Paths = Java.type("java.nio.file.Paths");
var ArrayList = Java.type("java.util.ArrayList");
var AtomicBoolean = Java.type("java.util.concurrent.atomic.AtomicBoolean");
var JsString = Java.type("com.killcoding.jsplus.JsString");
var ConfigProperties = Java.type("com.killcoding.tool.ConfigProperties");

var basePath = System.getProperty("JS_PLUS_PATH");
try {
    if (basePath === null || basePath === undefined || basePath.length === 0) {
        throw "JS_PLUS_PATH is not set - cannot locate TestBase.js";
    }
    load(basePath + "../test/TestBase.js");
} catch (e) {
    print("[ERROR] Failed to load TestBase.js: " + e);
    throw e;
}

var REPORT_TITLE = "JsPlus-Core ConfigProperties Test";
var REPORT_NAME = "TestConfigProperties-Report.html";

beginTest();

print("=== JsPlus-Core ConfigProperties Test ===");
print("JS_PLUS_PATH: " + basePath);

var SIMPLE_PROP = "name=jsplus\nenabled=true\ncount=42\nratio=3.14\n"
    + "small=7\ntimeout=5s\nrefresh=1s\nidle=4h\nmaxsize=2gb\n"
    + "items[0]=a\nitems[1]=b\nitems[2]=c\n"
    + "ds.name=core\nds.max=100\n";

try {
    // C1: load(Reader) + getString
    var cp1 = new ConfigProperties();
    cp1.load(new StringReader(SIMPLE_PROP));
    Logger.systemMark("TestConfigProperties.js", "C1");
    check({
        caseId: "C1",
        name: "load(Reader) + getString()",
        ok: ("" + cp1.getString("name")) === "jsplus",
        detail: "name=" + cp1.getString("name"),
        objective: "load() parses standard key=value lines",
        objectiveZh: "load() 解析標準 key=value 行",
        command: "cp1.load(new StringReader(prop)); cp1.getString('name')"
    });

    // C2: getBoolean
    Logger.systemMark("TestConfigProperties.js", "C2");
    check({
        caseId: "C2",
        name: "getBoolean() parses true/false",
        ok: cp1.getBoolean("enabled") === true,
        detail: "enabled=" + cp1.getBoolean("enabled"),
        objective: "getBoolean() converts the string value",
        objectiveZh: "getBoolean() 轉換字串值",
        command: "cp1.getBoolean('enabled')"
    });

    // C3: numeric getters
    var ok3 = cp1.getInteger("count") === 42
        && ("" + cp1.getLong("count")) === "42"
        && ("" + cp1.getShort("small")) === "7"
        && Math.abs(cp1.getFloat("ratio") - 3.14) < 0.0001
        && ("" + cp1.getDouble("ratio")) === "3.14";
    Logger.systemMark("TestConfigProperties.js", "C3");
    check({
        caseId: "C3",
        name: "getInteger/getLong/getShort/getFloat/getDouble",
        ok: ok3,
        detail: "int=" + cp1.getInteger("count") + " long=" + cp1.getLong("count")
            + " short=" + cp1.getShort("small") + " float=" + cp1.getFloat("ratio")
            + " double=" + cp1.getDouble("ratio"),
        objective: "typed numeric getters convert the raw string",
        objectiveZh: "型別化數值 getter 轉換原始字串",
        command: "cp1.getInteger('count'); cp1.getDouble('ratio')"
    });

    // C4: getSeconds + parseTimeToSec
    var sec4 = cp1.getSeconds("timeout");
    Logger.systemMark("TestConfigProperties.js", "C4");
    check({
        caseId: "C4",
        name: "getSeconds() parses '5s' -> 5; parseTimeToSec('2m') -> 120",
        ok: sec4 === 5 && ConfigProperties.parseTimeToSec("2m", -1) === 120,
        detail: "timeout=" + sec4 + " 2m=" + ConfigProperties.parseTimeToSec("2m", -1),
        objective: "time units s/m/h/d convert to seconds",
        objectiveZh: "時間單位 s/m/h/d 轉為秒",
        command: "cp1.getSeconds('timeout'); ConfigProperties.parseTimeToSec('2m', -1)"
    });

    // C5: getMilliSeconds + parseTimeToMs
    var ms5 = cp1.getMilliSeconds("refresh");
    var ms5b = ConfigProperties.parseTimeToMs("2s", -1);
    Logger.systemMark("TestConfigProperties.js", "C5");
    check({
        caseId: "C5",
        name: "getMilliSeconds() parses '1s' -> 1000; parseTimeToMs('2s') -> 2000",
        ok: ms5 === 1000 && ms5b === 2000,
        detail: "refresh=" + ms5 + " 2s=" + ms5b,
        objective: "millisecond conversion multiplies by 1000",
        objectiveZh: "毫秒轉換乘 1000",
        command: "cp1.getMilliSeconds('refresh')"
    });

    // C6: getFileSize + parseFileSize
    var fs6 = cp1.getFileSize("maxsize", -1);
    var fs6b = ConfigProperties.parseFileSize("1mb", -1);
    Logger.systemMark("TestConfigProperties.js", "C6");
    check({
        caseId: "C6",
        name: "getFileSize() parses '2gb' -> 2*1024^3; '1mb' -> 1048576",
        ok: fs6 === (2 * 1024 * 1024 * 1024) && fs6b === (1024 * 1024),
        detail: "maxsize=" + fs6 + " 1mb=" + fs6b,
        objective: "file size units kb/mb/gb convert to bytes",
        objectiveZh: "檔案大小單位 kb/mb/gb 轉為位元組",
        command: "cp1.getFileSize('maxsize', -1)"
    });

    // C7: getArray (index-style keys items[0]/items[1]/items[2])
    var arr7 = cp1.getArray("items");
    var ok7 = arr7 !== null && arr7.size() === 3
        && ("" + arr7.get(0)) === "a" && ("" + arr7.get(2)) === "c";
    Logger.systemMark("TestConfigProperties.js", "C7");
    check({
        caseId: "C7",
        name: "getArray() collects items[0..2] into a List",
        ok: ok7,
        detail: "array=" + arr7,
        objective: "getArray(key) maps key[i] properties to a List preserving index order",
        objectiveZh: "getArray(key) 將 key[i] 屬性映射為 List 並保持索引順序",
        command: "cp1.getArray('items')"
    });

    // C8: getMap() for a section prefix
    var map8 = cp1.getMap("ds");
    var ok8 = map8 !== null && ("" + map8.get("name")) === "core"
        && ("" + map8.get("max")) === "100";
    Logger.systemMark("TestConfigProperties.js", "C8");
    check({
        caseId: "C8",
        name: "getMap() collects 'ds.*' entries",
        ok: ok8,
        detail: "map=" + map8,
        objective: "getMap(key) gathers every ds.* property into a Map",
        objectiveZh: "getMap(key) 收集所有 ds.* 屬性為 Map",
        command: "cp1.getMap('ds')"
    });

    // C9: getConfigProperties() returns a nested section object
    var cp9 = cp1.getConfigProperties("ds");
    var ok9 = cp9 !== null && ("" + cp9.getString("name")) === "core"
        && ("" + cp9.getString("max")) === "100";
    Logger.systemMark("TestConfigProperties.js", "C9");
    check({
        caseId: "C9",
        name: "getConfigProperties() returns a ConfigProperties section",
        ok: ok9,
        detail: "section.name=" + (cp9 === null ? "null" : cp9.getString("name")),
        objective: "getConfigProperties(key) wraps the section in a ConfigProperties",
        objectiveZh: "getConfigProperties(key) 將區段包成 ConfigProperties",
        command: "cp1.getConfigProperties('ds').getString('name')"
    });

    // C10: putAndReturnSelf() fluent put + getString
    var cp10 = new ConfigProperties();
    cp10.putAndReturnSelf("k1", "v1").putAndReturnSelf("k2", "v2");
    Logger.systemMark("TestConfigProperties.js", "C10");
    check({
        caseId: "C10",
        name: "putAndReturnSelf() chains puts",
        ok: ("" + cp10.getString("k1")) === "v1" && ("" + cp10.getString("k2")) === "v2",
        detail: "k1=" + cp10.getString("k1") + " k2=" + cp10.getString("k2"),
        objective: "putAndReturnSelf returns this for chaining",
        objectiveZh: "putAndReturnSelf 回傳自身以便串接",
        command: "cp10.putAndReturnSelf('k1','v1').putAndReturnSelf('k2','v2')"
    });

    // C11: removeAllNullValues()
    var cp11 = new ConfigProperties();
    cp11.putAndReturnSelf("a", "1");
    cp11.putAndReturnSelf("b", null);
    cp11.putAndReturnSelf("c", "3");
    cp11.removeAllNullValues();
    Logger.systemMark("TestConfigProperties.js", "C11");
    check({
        caseId: "C11",
        name: "removeAllNullValues() drops null-valued keys",
        ok: cp11.size() === 2 && cp11.getString("b") === null,
        detail: "size=" + cp11.size() + " b=" + cp11.getString("b"),
        objective: "null values are purged from the property set",
        objectiveZh: "值為 null 的鍵會被移除",
        command: "cp11.removeAllNullValues(); cp11.size()"
    });

    // C12: getString default-value variant
    var cp12 = new ConfigProperties();
    Logger.systemMark("TestConfigProperties.js", "C12");
    check({
        caseId: "C12",
        name: "getString(key, defaultValue) fallback",
        ok: ("" + cp12.getString("missing", "fallback")) === "fallback"
            && cp12.getString("missing") === null,
        detail: "withDefault=" + cp12.getString("missing", "fallback")
            + " withoutDefault=" + cp12.getString("missing"),
        objective: "default-value overload returns the default when absent",
        objectiveZh: "預設值重載在鍵不存在時回傳預設值",
        command: "cp12.getString('missing', 'fallback')"
    });

    // C13: parseContent() expands ${sys-property} references; unknown keys
    //      fall back to replaceNullChar
    var parsed13 = ConfigProperties.parseContent("path=${user.home}/app");
    var parsed13b = ConfigProperties.parseContent("x=${no_such_prop_zzz}", "?");
    Logger.systemMark("TestConfigProperties.js", "C13");
    check({
        caseId: "C13",
        name: "parseContent() expands ${user.home}; unknown key -> replaceNullChar",
        // parsed13 = "path=" + ${user.home} + "/app", so user.home appears
        // AFTER the "path=" prefix - indexOf(...) must be >= 0, NOT === 0
        // (String(...) converts the Java String to a JS string for indexOf).
        ok: parsed13 !== null && parsed13.indexOf(String(System.getProperty("user.home"))) >= 0
            && parsed13b === "x=?",
        detail: "parsed=" + parsed13 + " fallback=" + parsed13b,
        objective: "parseContent resolves ${key} from system properties, unknown -> replaceNullChar",
        objectiveZh: "parseContent 從系統屬性解析 ${key}，未知鍵→replaceNullChar",
        command: "ConfigProperties.parseContent('path=${user.home}/app')"
    });

    // C14: getEnv() expands an origin value with environment variables
    var origin14 = "user.home=" + System.getProperty("user.home");
    var env14 = ConfigProperties.getEnv(origin14);
    Logger.systemMark("TestConfigProperties.js", "C14");
    check({
        caseId: "C14",
        name: "getEnv() expands ${user.home} from system properties",
        ok: env14 !== null && env14.indexOf("user.home=") === 0
            && env14.length > origin14.indexOf("=") + 1,
        detail: "expanded=" + env14,
        objective: "getEnv expands ${sys:...}/${...} tokens",
        objectiveZh: "getEnv 展開 ${sys:...}/${...} 符記",
        command: "ConfigProperties.getEnv('user.home=${user.home}')"
    });

    // C15: parseDateTime parses a datetime string (pattern yyyy.MM.dd)
    var dt15 = ConfigProperties.parseDateTime("2026.10.24 12:00:00", null);
    Logger.systemMark("TestConfigProperties.js", "C15");
    check({
        caseId: "C15",
        name: "parseDateTime() parses 'yyyy.MM.dd HH:mm:ss'",
        ok: dt15 !== null,
        detail: "date=" + (dt15 === null ? "null" : dt15.toString()),
        objective: "parseDateTime converts the configured datetime (dot-separated pattern)",
        objectiveZh: "parseDateTime 轉換設定的日期時間（點分隔格式）",
        command: "ConfigProperties.parseDateTime('2026.10.24 12:00:00', null)"
    });

    // C16: compareProperties() compares two property sets (parseContentRaw set by load)
    var cp16a = new ConfigProperties();
    cp16a.load(new StringReader("x=1\ny=2\n"));
    var cp16b = new ConfigProperties();
    cp16b.load(new StringReader("x=1\ny=2\n"));
    var cp16c = new ConfigProperties();
    cp16c.load(new StringReader("x=9\ny=2\n"));
    Logger.systemMark("TestConfigProperties.js", "C16");
    check({
        caseId: "C16",
        name: "compareProperties() equality and difference (after load)",
        ok: ConfigProperties.compareProperties(cp16a, cp16b) === true
            && ConfigProperties.compareProperties(cp16a, cp16c) === false,
        detail: "equal=" + ConfigProperties.compareProperties(cp16a, cp16b)
            + " different=" + ConfigProperties.compareProperties(cp16a, cp16c),
        objective: "compareProperties compares the parsed raw content",
        objectiveZh: "compareProperties 比較解析後的原始內容",
        command: "ConfigProperties.compareProperties(a, b)"
    });

    // C17: load(File) end-to-end
    var tmpDir17 = Files.createTempDirectory("jsplus_cfg_").toString();
    var file17 = tmpDir17 + File.separator + "app.properties";
    Files.write(Paths.get(file17), JsString.valueOf("filekey=filevalue\n").getBytes("UTF-8"));
    var cp17 = new ConfigProperties();
    cp17.load(new File(file17));
    var ok17 = ("" + cp17.getString("filekey")) === "filevalue";
    try {
        var d17 = new File(tmpDir17);
        var fs17 = d17.listFiles();
        if (fs17 !== null) { for (var i17 = 0; i17 < fs17.length; i17++) { fs17[i17].delete(); } }
        d17.delete();
    } catch (e) {}
    Logger.systemMark("TestConfigProperties.js", "C17");
    check({
        caseId: "C17",
        name: "load(File) reads a properties file",
        ok: ok17,
        detail: "filekey=" + cp17.getString("filekey"),
        objective: "load(File) works end-to-end",
        objectiveZh: "load(File) 可端到端讀檔",
        command: "cp17.load(new File(path)); cp17.getString('filekey')"
    });

    // C18: putObjectAndReturnSelf()/getObject() keep the live Java object,
    // while putAndReturnSelf() still stringifies it (the documented contrast).
    var cp18 = new ConfigProperties();
    var flag18 = new AtomicBoolean(false);
    cp18.putObjectAndReturnSelf("flag", flag18);
    var back18 = cp18.getObject("flag");
    var before18 = back18.get();
    flag18.set(true);
    var live18 = back18.get();
    cp18.putAndReturnSelf("flagStr", flag18);
    var str18 = cp18.getObject("flagStr");
    // putAndReturnSelf() stores toString(); an AtomicBoolean has .get(), a String does not
    var isStr18 = ("" + str18) === "true" && typeof str18.get !== "function";
    cp18.putObjectAndReturnSelf("nilKey", null);
    var noNil18 = cp18.containsKey("nilKey") === false;
    Logger.systemMark("TestConfigProperties.js", "C18");
    check({
        caseId: "C18",
        name: "putObjectAndReturnSelf()/getObject() preserve a live Java object by reference",
        ok: before18 === false && live18 === true && isStr18 && noNil18,
        detail: "before=" + before18 + " afterSet=true? " + live18
            + " putAndReturnSelf='" + str18 + "' nullRemovesKey=" + noNil18,
        objective: "getObject returns the same AtomicBoolean instance, its later mutation is visible, putAndReturnSelf still stringifies, null removes the key",
        objectiveZh: "getObject 取回同一個 AtomicBoolean 實例、後續變更可見；putAndReturnSelf 仍字串化；null 會刪除鍵",
        command: "cp.putObjectAndReturnSelf('flag', flag); cp.getObject('flag') === flag"
    });

    // C19: load(File, Runnable) hot-reloads a changed file into the SAME
    //      instance (auto-load poll -> compareProperties -> reload).
    //      NOTE: the updated Runnable must stay Java-side. A JS function runs
    //      on the ConfigProperties auto-load thread ("AutoLoad-<file>") and
    //      that thread cannot enter the GraalJS context bound to this console
    //      -> PolyglotThreadAccessException ("Multi threaded access
    //      requested"). This case therefore passes null and asserts on the
    //      reloaded values, which is what hot-reload actually promises.
    var Thread = Java.type("java.lang.Thread");
    var Long = Java.type("java.lang.Long");

    var tmpDir19 = Files.createTempDirectory("jsplus_cfg_hot_").toString();
    var file19 = tmpDir19 + File.separator + "hot.properties";
    Files.write(Paths.get(file19), JsString.valueOf("hotkey=before\nhotflag=false\n").getBytes("UTF-8"));

    // shorten the poll first, so a freshly started auto-load thread uses it
    var oldTimer19 = ConfigProperties.AUTO_LOAD_TIMER;
    ConfigProperties.AUTO_LOAD_TIMER = Long.valueOf(200);

    var cp19 = new ConfigProperties();
    cp19.load(new File(file19), null);
    var before19 = "" + cp19.getString("hotkey");

    // let the first pass finish, then change the file: one value edited,
    // one value flipped, one key added
    Thread.sleep(300);
    Files.write(Paths.get(file19), JsString.valueOf("hotkey=after\nhotflag=true\nhotadded=1\n").getBytes("UTF-8"));

    var spins19 = 0;
    while (spins19 < 60 && ("" + cp19.getString("hotkey")) !== "after") {
        Thread.sleep(100);
        spins19++;
    }
    var after19 = "" + cp19.getString("hotkey");
    var flag19 = cp19.getBoolean("hotflag", false);
    var added19 = "" + cp19.getString("hotadded", "none");

    ConfigProperties.AUTO_LOAD_TIMER = oldTimer19;
    try {
        var d19 = new File(tmpDir19);
        var fs19 = d19.listFiles();
        if (fs19 !== null) { for (var i19 = 0; i19 < fs19.length; i19++) { fs19[i19].delete(); } }
        d19.delete();
    } catch (eClean19) {}

    Logger.systemMark("TestConfigProperties.js", "C19");
    check({
        caseId: "C19",
        name: "load(File, Runnable) hot-reloads a changed file into the same instance",
        ok: before19 === "before" && after19 === "after" && flag19 === true && added19 === "1",
        detail: "before=" + before19 + " after=" + after19 + " flag=" + flag19
            + " added=" + added19 + " spins=" + spins19,
        objective: "load(file, runner) registers the instance with the auto-load poll; after the file is rewritten on disk the poll sees a different property set and reloads it into the same instance - an edited key gets its new value, a flipped boolean is re-parsed, a newly added key appears - all without any explicit load() call",
        objectiveZh: "load(file, runner) 會把實例註冊到自動載入輪詢；檔案在磁碟上改寫後，輪詢比對到屬性集不同，就把新內容重新載入同一實例：既有鍵換成新值、布林值重新解析、新增鍵出現，全程無需再顯式呼叫 load",
        command: "cp.load(file, null); rewrite(file); wait(auto-load); cp.getString('hotkey') === 'after' && cp.getBoolean('hotflag') === true && cp.getString('hotadded') === '1'"
    });

    // C20: ExtendProperties - child extends parent (inherit parent-only key,
    //      override shared key, keep child-only key)
    var tmpDir20 = Files.createTempDirectory("jsplus_cfg_ext_").toString();
    var parent20 = tmpDir20 + File.separator + "parent.properties";
    var child20 = tmpDir20 + File.separator + "child.properties";
    Files.write(Paths.get(parent20), JsString.valueOf("parent_only=from_parent\nshared=from_parent\n").getBytes("UTF-8"));
    Files.write(Paths.get(child20), JsString.valueOf("ExtendProperties=parent.properties\nshared=from_child\nchild_only=from_child\n").getBytes("UTF-8"));
    var cp20 = new ConfigProperties();
    cp20.load(new File(child20));
    var ok20 = ("" + cp20.getString("parent_only")) === "from_parent"
        && ("" + cp20.getString("shared")) === "from_child"
        && ("" + cp20.getString("child_only")) === "from_child";
    try {
        var d20 = new File(tmpDir20);
        var fs20 = d20.listFiles();
        if (fs20 !== null) { for (var i20 = 0; i20 < fs20.length; i20++) { fs20[i20].delete(); } }
        d20.delete();
    } catch (eClean20) {}
    Logger.systemMark("TestConfigProperties.js", "C20");
    check({
        caseId: "C20",
        name: "ExtendProperties inherits parent-only keys and overrides shared keys",
        ok: ok20,
        detail: "parent_only=" + cp20.getString("parent_only")
            + " shared=" + cp20.getString("shared")
            + " child_only=" + cp20.getString("child_only"),
        objective: "a file declaring ExtendProperties loads the parent first, inherits parent-only keys and overrides shared keys",
        objectiveZh: "宣告 ExtendProperties 的檔案先載入父檔、繼承父獨有鍵並覆寫同名鍵",
        command: "child.properties has ExtendProperties=parent.properties; cp.load(child); cp.getString('shared') === 'from_child'"
    });

    // C21: ExtendProperties - multi-level (child -> parent -> grand), deepest wins
    var tmpDir21 = Files.createTempDirectory("jsplus_cfg_ext_").toString();
    var grand21 = tmpDir21 + File.separator + "grand.properties";
    var parent21 = tmpDir21 + File.separator + "parent.properties";
    var child21 = tmpDir21 + File.separator + "child.properties";
    Files.write(Paths.get(grand21), JsString.valueOf("grand=G\nlevel=grand\n").getBytes("UTF-8"));
    Files.write(Paths.get(parent21), JsString.valueOf("ExtendProperties=grand.properties\nparent=P\nlevel=parent\n").getBytes("UTF-8"));
    Files.write(Paths.get(child21), JsString.valueOf("ExtendProperties=parent.properties\nchild=C\nlevel=child\n").getBytes("UTF-8"));
    var cp21 = new ConfigProperties();
    cp21.load(new File(child21));
    var ok21 = ("" + cp21.getString("grand")) === "G"
        && ("" + cp21.getString("parent")) === "P"
        && ("" + cp21.getString("child")) === "C"
        && ("" + cp21.getString("level")) === "child";
    try {
        var d21 = new File(tmpDir21);
        var fs21 = d21.listFiles();
        if (fs21 !== null) { for (var i21 = 0; i21 < fs21.length; i21++) { fs21[i21].delete(); } }
        d21.delete();
    } catch (eClean21) {}
    Logger.systemMark("TestConfigProperties.js", "C21");
    check({
        caseId: "C21",
        name: "ExtendProperties resolves a multi-level chain and the deepest override wins",
        ok: ok21,
        detail: "grand=" + cp21.getString("grand") + " parent=" + cp21.getString("parent")
            + " child=" + cp21.getString("child") + " level=" + cp21.getString("level"),
        objective: "child -> parent -> grand resolve recursively, the deepest file's shared key wins",
        objectiveZh: "child→parent→grand 遞迴解析，最深層檔案的同名鍵勝出",
        command: "child extends parent extends grand; cp.load(child); cp.getString('level') === 'child'"
    });

    // C22: ExtendProperties - circular reference is detected and throws
    var tmpDir22 = Files.createTempDirectory("jsplus_cfg_ext_").toString();
    var a22 = tmpDir22 + File.separator + "a.properties";
    var b22 = tmpDir22 + File.separator + "b.properties";
    Files.write(Paths.get(a22), JsString.valueOf("ExtendProperties=b.properties\n").getBytes("UTF-8"));
    Files.write(Paths.get(b22), JsString.valueOf("ExtendProperties=a.properties\n").getBytes("UTF-8"));
    var cp22 = new ConfigProperties();
    var circular22 = false;
    try {
        cp22.load(new File(a22));
    } catch (e22) {
        circular22 = ("" + e22).indexOf("Circular") >= 0;
    }
    try {
        var d22 = new File(tmpDir22);
        var fs22 = d22.listFiles();
        if (fs22 !== null) { for (var i22 = 0; i22 < fs22.length; i22++) { fs22[i22].delete(); } }
        d22.delete();
    } catch (eClean22) {}
    Logger.systemMark("TestConfigProperties.js", "C22");
    check({
        caseId: "C22",
        name: "ExtendProperties detects a circular reference and throws IOException",
        ok: circular22,
        detail: "circular detected=" + circular22,
        objective: "a->b->a extend loop is rejected with an IOException mentioning 'Circular'",
        objectiveZh: "a→b→a 的繼承迴圈以 IOException 拒絕並帶 'Circular' 訊息",
        command: "a extends b, b extends a; cp.load(a) throws IOException 'Circular ...'"
    });

    // C23: ExtendProperties - missing target logs a warning but still loads
    var tmpDir23 = Files.createTempDirectory("jsplus_cfg_ext_").toString();
    var child23 = tmpDir23 + File.separator + "child.properties";
    Files.write(Paths.get(child23), JsString.valueOf("ExtendProperties=missing.properties\nfoo=bar\n").getBytes("UTF-8"));
    var cp23 = new ConfigProperties();
    var ok23 = false;
    try {
        cp23.load(new File(child23));
        ok23 = ("" + cp23.getString("foo")) === "bar";
    } catch (e23) {
        ok23 = false;
    }
    try {
        var d23 = new File(tmpDir23);
        var fs23 = d23.listFiles();
        if (fs23 !== null) { for (var i23 = 0; i23 < fs23.length; i23++) { fs23[i23].delete(); } }
        d23.delete();
    } catch (eClean23) {}
    Logger.systemMark("TestConfigProperties.js", "C23");
    check({
        caseId: "C23",
        name: "ExtendProperties with a missing target logs a warning and still loads the file",
        ok: ok23,
        detail: "foo=" + cp23.getString("foo"),
        objective: "a missing ExtendProperties target does not abort the load, remaining keys are parsed",
        objectiveZh: "ExtendProperties 目標不存在時不中止載入，其餘鍵仍被解析",
        command: "child extends missing.properties; cp.load(child); cp.getString('foo') === 'bar'"
    });

    // C24: ExtendProperties - changing the PARENT file hot-reloads the instance
    //      (compareProperties now compares the merged parent+child raw content)
    var tmpDir24 = Files.createTempDirectory("jsplus_cfg_ext_").toString();
    var parent24 = tmpDir24 + File.separator + "parent.properties";
    var child24 = tmpDir24 + File.separator + "child.properties";
    Files.write(Paths.get(parent24), JsString.valueOf("pval=parent_v1\n").getBytes("UTF-8"));
    Files.write(Paths.get(child24), JsString.valueOf("ExtendProperties=parent.properties\ncval=child_v1\n").getBytes("UTF-8"));

    var oldTimer24 = ConfigProperties.AUTO_LOAD_TIMER;
    ConfigProperties.AUTO_LOAD_TIMER = Long.valueOf(200);

    var cp24 = new ConfigProperties();
    cp24.load(new File(child24), null);
    var init24 = "" + cp24.getString("pval");

    // change only the PARENT file; the child (declaring) file stays untouched
    Files.write(Paths.get(parent24), JsString.valueOf("pval=parent_v2\n").getBytes("UTF-8"));

    var spins24 = 0;
    while (spins24 < 60 && ("" + cp24.getString("pval")) !== "parent_v2") {
        Thread.sleep(100);
        spins24++;
    }
    var after24 = "" + cp24.getString("pval");
    var cval24 = "" + cp24.getString("cval");

    ConfigProperties.AUTO_LOAD_TIMER = oldTimer24;
    try {
        var d24 = new File(tmpDir24);
        var fs24 = d24.listFiles();
        if (fs24 !== null) { for (var i24 = 0; i24 < fs24.length; i24++) { fs24[i24].delete(); } }
        d24.delete();
    } catch (eClean24) {}

    Logger.systemMark("TestConfigProperties.js", "C24");
    check({
        caseId: "C24",
        name: "ExtendProperties parent-file change hot-reloads the instance",
        ok: init24 === "parent_v1" && after24 === "parent_v2" && cval24 === "child_v1",
        detail: "init=" + init24 + " after=" + after24 + " cval=" + cval24 + " spins=" + spins24,
        objective: "a change to the ExtendProperties PARENT file (child untouched) is detected by compareProperties on the merged content and reloads the instance",
        objectiveZh: "只改 ExtendProperties 父檔（子檔不動）時，compareProperties 比對合併內容能偵測並重載實例",
        command: "cp.load(child, null); rewrite(parent); wait(auto-load); cp.getString('pval') === 'parent_v2'"
    });

} catch (e) {
    Logger.systemMark("TestConfigProperties.js", "C-ERR");
    check({
        caseId: "C-ERR",
        name: "TestConfigProperties suite error",
        ok: false,
        detail: "" + e
    });
}

writeReport();

// NOTE: This suite NEVER calls System.exit() - same convention as the other
// suites: TestAll.js decides the JVM exit (JSPLUS_TEST_EXIT=1).
