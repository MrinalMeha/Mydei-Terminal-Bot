import { GoogleGenerativeAI } from "@google/generative-ai";
import readline from "readline";
import dotenv from "dotenv";

dotenv.config();

// ─── ANSI Color Palette ───────────────────────────────────────────────────────
const C = {
    reset: "\x1b[0m",
    bold: "\x1b[1m",
    dim: "\x1b[2m",
    italic: "\x1b[3m",

    // Text colors
    white: "\x1b[97m",
    cyan: "\x1b[96m",
    blue: "\x1b[94m",
    magenta: "\x1b[95m",
    yellow: "\x1b[93m",
    green: "\x1b[92m",
    red: "\x1b[91m",
    gray: "\x1b[90m",

    // Background colors
    bgBlue: "\x1b[44m",
    bgCyan: "\x1b[46m",
    bgMagenta: "\x1b[45m",
};

// ─── Utilities ────────────────────────────────────────────────────────────────
const width = process.stdout.columns || 80;

function line(char = "─", color = C.gray) {
    return `${color}${char.repeat(width)}${C.reset}`;
}

function box(text, color = C.cyan) {
    const pad = Math.floor((width - text.length - 4) / 2);
    const left = " ".repeat(Math.max(pad, 0));
    const right = " ".repeat(Math.max(width - pad - text.length - 4, 0));
    return `${color}┌${"─".repeat(width - 2)}┐\n│${left}  ${C.bold}${C.white}${text}${C.reset}${color}  ${right}│\n└${"─".repeat(width - 2)}┘${C.reset}`;
}

function timestamp() {
    return new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

function printBanner() {
    console.clear();
    console.log("");
    console.log(box("✦  Mydei CHAT  ✦", C.cyan));
    console.log("");
    console.log(`  ${C.dim}${C.cyan}Powered by Google Gemini 1.5 Flash  •  Type ${C.yellow}exit${C.cyan} or ${C.yellow}quit${C.cyan} to leave${C.reset}`);
    console.log(`  ${C.dim}${C.cyan}Type ${C.yellow}clear${C.cyan} to reset conversation  •  Type ${C.yellow}help${C.cyan} for commands${C.reset}`);
    console.log("");
    console.log(line("═", C.cyan));
    console.log("");
}

function printHelp() {
    console.log(`\n  ${C.bold}${C.yellow}📋 Available Commands${C.reset}`);
    console.log(`  ${line("─", C.yellow)}`);
    console.log(`  ${C.yellow}exit${C.reset}  ${C.dim}or${C.reset}  ${C.yellow}quit${C.reset}   — End the chat session`);
    console.log(`  ${C.yellow}clear${C.reset}            — Clear conversation history & start fresh`);
    console.log(`  ${C.yellow}history${C.reset}          — Show conversation turn count`);
    console.log(`  ${C.yellow}help${C.reset}             — Show this help menu`);
    console.log(`  ${C.gray}(anything else)  — Send a message to Gemini${C.reset}\n`);
}

function printUserMessage(msg) {
    const ts = timestamp();
    console.log(`\n  ${C.bgCyan}${C.bold} YOU ${C.reset}  ${C.dim}${ts}${C.reset}`);
    console.log(`  ${C.white}${msg}${C.reset}`);
}

function printBotMessage(msg) {
    const ts = timestamp();
    console.log(`\n  ${C.bgMagenta}${C.bold} Mydei ${C.reset}  ${C.dim}${ts}${C.reset}`);
    // Simple word-wrap for long lines
    const words = msg.split(" ");
    let currentLine = "  ";
    for (const word of words) {
        if ((currentLine + word).length > width - 2) {
            console.log(`${C.magenta}${currentLine}${C.reset}`);
            currentLine = "  " + word + " ";
        } else {
            currentLine += word + " ";
        }
    }
    if (currentLine.trim()) {
        console.log(`${C.magenta}${currentLine}${C.reset}`);
    }
}

function printThinking() {
    process.stdout.write(`\n  ${C.dim}${C.cyan}⏳ Mydei is thinking...${C.reset}`);
}

function clearThinking() {
    process.stdout.write("\r" + " ".repeat(40) + "\r");
}

function printError(msg) {
    console.log(`\n  ${C.red}⚠  Error: ${msg}${C.reset}\n`);
}

function printGoodbye() {
    console.log("");
    console.log(line("═", C.cyan));
    console.log(`\n  ${C.cyan}${C.bold}Thanks for chatting with Mydei! Goodbye 👋${C.reset}\n`);
    console.log(line("─", C.gray));
    console.log("");
}

// ─── Main ─────────────────────────────────────────────────────────────────────
async function main() {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        console.log(`\n  ${C.red}${C.bold}Missing GEMINI_API_KEY!${C.reset}`);
        console.log(`  ${C.yellow}Please add GEMINI_API_KEY=your_key_here to your .env file${C.reset}\n`);
        process.exit(1);
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    let chat = model.startChat({
        history: [],
        generationConfig: {
            maxOutputTokens: 2048,
            temperature: 0.9,
        },
    });

    let turnCount = 0;

    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
        terminal: true,
    });

    printBanner();

    const prompt = () => {
        rl.question(`\n  ${C.cyan}${C.bold}›${C.reset} `, async (input) => {
            const userInput = input.trim();

            if (!userInput) {
                prompt();
                return;
            }

            // ── Command handling ──────────────────────────────────────────────────
            const cmd = userInput.toLowerCase();

            if (cmd === "exit" || cmd === "quit") {
                printGoodbye();
                rl.close();
                process.exit(0);
            }

            if (cmd === "help") {
                printHelp();
                prompt();
                return;
            }

            if (cmd === "clear") {
                turnCount = 0;
                chat = model.startChat({
                    history: [],
                    generationConfig: { maxOutputTokens: 2048, temperature: 0.9 },
                });
                printBanner();
                console.log(`  ${C.green}✓ Conversation cleared. Starting fresh!${C.reset}`);
                prompt();
                return;
            }

            if (cmd === "history") {
                console.log(`\n  ${C.cyan}📊 Conversation turns so far: ${C.bold}${turnCount}${C.reset}\n`);
                prompt();
                return;
            }

            // ── Send to Gemini ────────────────────────────────────────────────────
            printUserMessage(userInput);
            printThinking();

            try {
                const result = await chat.sendMessage(userInput);
                const response = result.response;
                const text = response.text();

                clearThinking();
                turnCount++;
                printBotMessage(text);
                console.log(`\n  ${C.gray}${line("─", C.gray)}${C.reset}`);
            } catch (err) {
                clearThinking();
                if (err.message?.includes("API_KEY_INVALID")) {
                    printError("Invalid Gemini API key. Check your .env file.");
                } else if (err.message?.includes("QUOTA")) {
                    printError("API quota exceeded. Try again later.");
                } else {
                    printError(err.message || "An unknown error occurred.");
                }
            }

            prompt();
        });
    };

    // Handle Ctrl+C gracefully
    rl.on("SIGINT", () => {
        printGoodbye();
        process.exit(0);
    });

    prompt();
}

main();
