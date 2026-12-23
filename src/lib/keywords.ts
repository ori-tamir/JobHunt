/**
 * Keyword dictionary for matching job descriptions to topics and roles.
 * Latin terms match on word boundaries, Hebrew terms match as substrings
 * (Hebrew attaches prefixes such as ב, ו, ה directly to words).
 * Extend freely: more synonyms means better detection.
 */

export const TOPIC_KEYWORDS: Record<string, string[]> = {
  "bit-manipulation": ["bit manipulation", "bitwise", "bit-wise", "bit masks", "bitmask", "registers", "register-level", "ביטים", "פעולות ביט"],
  "c-pointers-and-memory": ["C", "ANSI C", "embedded C", "pointers", "memory management", "malloc", "memory leaks", "שפת C", "שפת סי", "מצביעים"],
  "linked-list-circular-buffer-two-pointers": ["data structures", "linked list", "circular buffer", "ring buffer", "queues", "stacks", "hash table", "מבני נתונים"],
  "os-virtual-memory-processes-threads": [
    "operating systems", "operating system", "OS internals", "virtual memory", "multithreading", "multi-threading", "threads", "concurrency",
    "synchronization", "processes", "scheduling", "RTOS", "FreeRTOS", "Linux kernel", "kernel", "מערכות הפעלה", "תהליכונים", "מקביליות",
  ],
  "oop-in-c-and-python": ["C++", "OOP", "object oriented", "object-oriented", "design patterns", "C#", "Java", "תכנות מונחה עצמים"],
  "pipeline-and-cache": [
    "computer architecture", "CPU architecture", "microarchitecture", "pipeline", "cache", "caches", "memory hierarchy", "ARM", "RISC-V", "x86",
    "ארכיטקטורת מחשבים", "מיקרו-ארכיטקטורה", "זיכרון מטמון",
  ],
  "digital-logic-design": [
    "digital design", "digital logic", "logic design", "digital systems", "Boolean algebra", "Karnaugh", "combinational logic",
    "logic gates", "two's complement", "fixed point", "fixed-point", "תכן לוגי", "תכנון לוגי", "מערכות ספרתיות", "לוגיקה ספרתית", "אלגברה בוליאנית",
  ],
  "fsm-setup-and-hold-time": [
    "digital design", "digital logic", "logic design", "state machine", "state machines", "FSM", "timing", "setup time", "hold time", "setup and hold", "STA",
    "static timing analysis", "clock domain crossing", "CDC", "תכנון לוגי", "לוגיקה ספרתית", "מכונות מצבים",
  ],
  "behavioral-prep": ["team player", "communication skills", "interpersonal", "self-motivated", "יחסי אנוש", "עבודת צוות", "יכולת למידה"],
  "python-scripting-and-log-parsing": ["Python", "scripting", "scripts", "automation", "Perl", "TCL", "log parsing", "regex", "פייתון", "אוטומציה", "סקריפטים"],
  "linux-bash-git": ["Linux", "Unix", "bash", "shell", "command line", "Git", "version control", "CI/CD", "Jenkins", "לינוקס", "ניהול גרסאות"],
  "algorithms": ["algorithms", "algorithmic", "complexity", "dynamic programming", "graph algorithms", "sorting", "problem solving", "אלגוריתמים", "אלגוריתמיקה"],
  "verilog-systemverilog": ["Verilog", "SystemVerilog", "System Verilog", "VHDL", "HDL", "RTL", "FPGA", "synthesis", "שפת תיאור חומרה"],
  "verification-testbench-coverage-assertions": [
    "verification", "UVM", "testbench", "test bench", "coverage", "assertions", "SVA", "formal verification", "pre-silicon", "constrained random",
    "אימות", "וריפיקציה",
  ],
  "i2c-spi-uart-pcie": ["I2C", "SPI", "UART", "PCIe", "PCI Express", "USB", "Ethernet", "DDR", "AXI", "AMBA", "CAN bus", "protocols", "interfaces", "פרוטוקולים", "ממשקים"],
  "cmos-and-vlsi-basics": ["CMOS", "VLSI", "transistor", "transistors", "layout", "physical design", "place and route", "standard cells", "DRC", "LVS", "טרנזיסטורים"],
  "soc-power-analysis": ["power analysis", "low power", "low-power", "power consumption", "power management", "UPF", "PrimePower", "צריכת הספק"],
  "computer-networks": ["networking", "networks", "TCP/IP", "TCP", "UDP", "sockets", "routing", "OSI", "רשתות תקשורת", "רשתות"],
  "circuit-analysis": ["analog", "circuit design", "circuits", "op-amp", "op amp", "PCB", "schematics", "board design", "power supply", "signal integrity", "SPICE", "מעגלים", "אנלוגי"],
  "signals-and-dsp": ["DSP", "signal processing", "FFT", "FIR", "IIR", "filters", "sampling", "Fourier", "MATLAB", "עיבוד אותות", "מסננים"],
  "machine-learning-basics": ["machine learning", "deep learning", "neural networks", "PyTorch", "TensorFlow", "scikit-learn", "AI", "למידת מכונה", "בינה מלאכותית"],
  "amplifiers-and-feedback": ["analog design", "amplifier", "amplifiers", "op-amp", "opamp", "OTA", "feedback", "LNA", "bandgap", "מגבר", "מגברים", "אנלוגי"],
  "data-converters": ["ADC", "DAC", "data converter", "data converters", "SAR", "sigma-delta", "ממיר", "ממירים"],
  "rf-and-transmission-lines": ["RF", "microwave", "S-parameters", "impedance matching", "transmission line", "antenna", "Smith chart", "signal integrity", "תדר רדיו", "אנטנה"],
  "switching-power-converters": ["power electronics", "DC-DC", "buck", "boost", "flyback", "PMIC", "power supply", "LDO", "ספק כוח", "אלקטרוניקת הספק"],
  "semiconductor-process-and-yield": ["process engineer", "yield", "fab", "lithography", "etch", "deposition", "wafer", "CMP", "תפוקה", "פאב", "ייצור שבבים"],
  "manufacturing-test-and-spc": ["DFT", "ATE", "scan", "BIST", "JTAG", "SPC", "test program", "product engineer", "Cpk", "בדיקות ייצור"],
  "layout-basics": ["layout", "DRC", "LVS", "Virtuoso", "Calibre", "custom layout", "עימוד"],
};

/** Role keywords, keyed by roles.name_he. */
export const ROLE_KEYWORDS: Record<string, string[]> = {
  "תוכנה כללית": ["software engineer", "software developer", "backend", "full stack", "מפתח תוכנה", "מהנדס תוכנה"],
  "קושחה ותוכנה משובצת": ["firmware", "embedded", "microcontroller", "MCU", "bare metal", "RTOS", "קושחה", "משובצת", "אמבדד"],
  "תוכנה קרובה לחומרה מנהלי התקנים וגרעין": ["device driver", "drivers", "kernel", "BSP", "low level", "low-level", "bring-up", "דרייברים"],
  "אוטומציה ובדיקות תוכנה": ["QA", "test automation", "automation engineer", "testing", "בדיקות תוכנה"],
  "כלי אימות ותשתיות": ["infrastructure", "methodology", "flows", "EDA", "תשתיות"],
  "למידת מכונה ונתונים": ["machine learning", "deep learning", "data science", "PyTorch", "TensorFlow", "AI", "למידת מכונה"],
  "אלגוריתמים ועיבוד אותות": ["DSP", "signal processing", "algorithm engineer", "MATLAB", "עיבוד אותות"],
  "תכנון לוגי של שבב": ["RTL design", "logic design", "ASIC design", "front-end", "micro-architecture", "תכנון לוגי"],
  "אימות לפני ייצור": ["verification engineer", "design verification", "DV", "UVM", "pre-silicon", "אימות"],
  "בדיקות לתכנון": ["DFT", "design for test", "scan", "ATPG", "BIST"],
  "תכנון פיזי": ["physical design", "place and route", "timing closure", "back-end", "backend design"],
  "עימוד מעגלים": ["layout engineer", "mask design", "custom layout"],
  "תכנון אנלוגי ומעורב": ["analog design", "mixed-signal", "mixed signal", "ADC", "DAC", "PLL", "SerDes"],
  "ולידציה אחרי ייצור": ["post-silicon", "validation", "silicon validation", "bring-up", "ולידציה"],
  "תכנון מעגלים מודפסים וחומרה": ["PCB", "board design", "hardware engineer", "schematics", "Altium", "OrCAD"],
  "תדרי רדיו ותקשורת": ["RF", "antenna", "wireless", "microwave", "תדר רדיו"],
  "אלקטרוניקת הספק": ["power electronics", "DC-DC", "converters", "motor control", "אלקטרוניקת הספק"],
  "הנדסת מוצר ובדיקות ייצור": ["product engineer", "test engineer", "ATE", "yield", "manufacturing test"],
  "הנדסת תהליך ותפוקה במפעל": ["process engineer", "fab", "lithography", "etch", "yield engineer"],
};
