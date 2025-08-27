const display = document.getElementById("display");
const formulaDisplay = document.getElementById("formulaDisplay");
const buttons = document.querySelectorAll("#buttonPanel button");

let currentExpression = "";
let formulaExpression = "";
let lastWasEquals = false;

buttons.forEach(btn => {
    const text = btn.innerText;

    // Set colors
    if ("+-×÷=".includes(text)) btn.classList.add("special");
    if ("AC±/%".includes(text)) btn.classList.add("light");

    btn.addEventListener("click", () => handleInput(text));
});

function handleInput(cmd) {
    try {
        switch(cmd){
            case "AC":
                display.textContent = "0";
                formulaDisplay.textContent = "";
                currentExpression = "";
                formulaExpression = "";
                lastWasEquals = false;
                break;

            case "±":
                if(display.textContent !== "0" && display.textContent !== "Fehler"){
                    let val = parseFloat(display.textContent);
                    val = -val;
                    display.textContent = formatNumber(val).slice(0,10);
                    currentExpression = display.textContent;
                    formulaExpression = display.textContent;
                    formulaDisplay.textContent = formulaExpression;
                }
                break;

            case "%":
                handlePercent();
                break;

            case "=":
                if(currentExpression !== "" && display.textContent !== "Fehler"){
                    let expr = currentExpression;

                    // Prüfen ob Display ein Prozent enthält
                    let percentMatch = display.textContent.match(/^(-?\d+(?:\.\d+)?)([+\-×÷])(-?\d+(?:\.\d+)?)%$/);
                    if(percentMatch){
                        let a = parseFloat(percentMatch[1]);
                        let op = percentMatch[2] === "×" ? "*" : percentMatch[2] === "÷" ? "/" : percentMatch[2];
                        let b = parseFloat(percentMatch[3]);

                        if(op === "+" || op === "-"){
                            b = a * b / 100;
                        } else if(op === "*" || op === "/"){
                            b = b / 100;
                        }

                        expr = a + op + b;
                    }

                    let result = evaluate(expr);
                    formulaDisplay.textContent = display.textContent + " =";
                    display.textContent = result.toString().slice(0,10);
                    currentExpression = result==="Fehler"?"":result.toString();
                    formulaExpression = currentExpression;
                    lastWasEquals = true;
                }
                break;

            case "√":
                if(display.textContent !== "0" && display.textContent !== "Fehler"){
                    let val = parseFloat(display.textContent);
                    if(val<0){
                        display.textContent="Fehler";
                        formulaDisplay.textContent="";
                        currentExpression="";
                        formulaExpression="";
                    } else {
                        display.textContent = formatNumber(Math.sqrt(val)).slice(0,10);
                        currentExpression = display.textContent;
                        formulaExpression = `√(${val})`;
                        formulaDisplay.textContent = formulaExpression;
                    }
                }
                break;

            default:
                if(display.textContent==="Fehler") break;

                if(lastWasEquals){
                    if(/[0-9.]/.test(cmd)){
                        currentExpression = "";
                        display.textContent = "0";
                        formulaExpression = "";
                        formulaDisplay.textContent = "";
                    }
                    lastWasEquals = false;
                }

                // Block: Verhindert zwei Operatoren hintereinander
                if ("+-×÷".includes(cmd)) {
                    let lastChar = currentExpression.slice(-1);
                    if ("+-*/".includes(lastChar)) return; // ignoriert doppelten Operator
                }

                let dispChar = cmd;
                if(cmd==="×") cmd="*";
                if(cmd==="÷") cmd="/";

                let newDisplay = display.textContent==="0"?dispChar:display.textContent+dispChar;
                display.textContent = newDisplay.slice(0,10);
                currentExpression += cmd;
                formulaExpression += dispChar;
                formulaDisplay.textContent = formulaExpression;
        }
    } catch(e) {
        if(e instanceof Error && e.message.includes("Division durch 0")){
            display.textContent="Fehler";
            formulaDisplay.textContent="Warst du Kreide holen?:)";
            currentExpression="";
            formulaExpression="";
        } else {
            display.textContent="Fehler";
            formulaDisplay.textContent="";
            currentExpression="";
            formulaExpression="";
        }
    }
}

function handlePercent() {
    if(display.textContent==="0" || display.textContent==="Fehler") return;

    // Prüfen, ob ein Operator und eine zweite Zahl vorhanden sind
    let match = currentExpression.match(/^(-?\d+(?:\.\d+)?)([+\-*/])?(-?\d*(?:\.\d+)?)?$/);
    if(!match) return;

    let aStr = match[1];
    let op = match[2] || "";
    let bStr = match[3] || "";

    if(!bStr) return; // keine zweite Zahl, nichts tun

    // Display zeigt die Prozentzahl, intern wird sie erst bei '=' ausgewertet
    formulaExpression = aStr + (op==="*"?"×":op==="/"?"÷":op) + bStr + "%";
    display.textContent = formulaExpression.slice(0,10);
    formulaDisplay.textContent = formulaExpression;
}

function toPrettyExpression(expr){
    return expr.replace(/\*/g,"×").replace(/\//g,"÷");
}

function evaluate(expr){
    try{
        return formatNumber(calcWithPrecedence(expr));
    } catch(e){
        if(e.message.includes("Division durch 0")) throw e;
        return "Fehler";
    }
}

function formatNumber(val){
    return Number.isInteger(val)?val.toString():val.toString();
}

function calcWithPrecedence(expr){
    // Negative Zahl am Anfang korrekt erkennen
    expr = expr.replace(/^\-/,"0-");

    let tokens = expr.match(/(\d+\.\d+|\d+|[+\-*/])/g);
    if(!tokens) return 0;
    let values = [];
    let ops = [];

    const precedence = op => (op==="+"||op==="-")?1:2;

    const applyOp = (op,b,a) => {
        switch(op){
            case "+": return a+b;
            case "-": return a-b;
            case "*": return a*b;
            case "/": 
                if(b===0) throw new Error("Division durch 0");
                return a/b;
        }
    }

    for(let token of tokens){
        if(!isNaN(token)) values.push(parseFloat(token));
        else{
            while(ops.length && precedence(ops[ops.length-1])>=precedence(token)){
                values.push(applyOp(ops.pop(),values.pop(),values.pop()));
            }
            ops.push(token);
        }
    }

    while(ops.length){
        values.push(applyOp(ops.pop(),values.pop(),values.pop()));
    }
    return values[0];
}
