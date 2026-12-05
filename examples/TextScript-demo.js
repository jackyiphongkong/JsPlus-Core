// ============================================================================
// JsPlus-Core TextScript demo - scriptable text-template engine
// ----------------------------------------------------------------------------
// What this is : TextScript compiles a text template with '#' directives into
//                a JS function and runs it inside the console. Plain lines are
//                emitted literally, #{expr} is evaluated inline, and
//                #if/#else/#for/#code/#block/#end drive control flow.
// Run          : cmd /c "<JavaDir>\bin\java.exe" -cp "<LibHome jars>"
//                  com.killcoding.jsplus.Main -ScriptEngine graalvm.js
//                  -Env script -WriteHistory false
//                  -Task D:/Working/JsPlus-Core/examples/TextScript-demo.js < NUL
// Conventions  : template fixtures are EOF backtick literals (no string
//                concatenation); every java.lang.String crossing the GraalJS
//                boundary is unwrapped with com.killcoding.jsplus.JsString.
// ============================================================================

var System = Java.type("java.lang.System");
var JsString = Java.type("com.killcoding.jsplus.JsString");
var TextScript = Java.type("com.killcoding.jsplus.TextScript");

var basePath = System.getProperty("JS_PLUS_PATH");
print("=== JsPlus-Core TextScript demo ===");
print("JS_PLUS_PATH: " + basePath);

function str(s) {
    return JsString.valueOf(s).asString();
}

// ----------------------------------------------------------------------------
// [1] Variable injection + inline #{...} expression + #comment directive
// ----------------------------------------------------------------------------
var greeting = `#comment greeting template - directive line is dropped
Hello #{name}, welcome to JsPlus-Core!
Version: #{major}.#{minor}
#if(release)
Build: STABLE
#else
Build: DEV
#end
`;
var ts1 = new TextScript(greeting);
ts1.addParams({ name: "World", major: 6, minor: 1, release: true });
print("--- [1] variables + #{...} + #if/#else ---");
print(str(ts1.parse()));

// ----------------------------------------------------------------------------
// [2] #for loop + #if/#else over injected parameters
// ----------------------------------------------------------------------------
var report = `#comment row report
#for(var i=1;i<=3;i++)
Row #{i}: value=#{i*10}
#end
#if(total>0)
Total: #{total}
#else
Total: none
#end
`;
var ts2 = new TextScript(report);
ts2.addParams({ total: 60 });
print("--- [2] #for + #if/#else ---");
print(str(ts2.parse()));

// ----------------------------------------------------------------------------
// [3] Compiled JS function source (parse(true)) - see what the engine runs.
// NOTE: parse() consumes (closes) the scanner, so a fresh TextScript instance
// is required for parse(true) - one instance parses exactly once.
// ----------------------------------------------------------------------------
print("--- [3] compiled function source (parse(true)) ---");
var ts3 = new TextScript(greeting);
print(str(ts3.parse(true)));

print("=== TextScript demo finished ===");

// Hard-halt: non-daemon framework threads (DetectSystemExit / AutoLoad /
// ScriptConsole pool) would otherwise keep the JVM alive after main() returns
// (same mechanism as test/_RunOne.js; halt is not System.exit).
Java.type("java.lang.Runtime").getRuntime().halt(0);
