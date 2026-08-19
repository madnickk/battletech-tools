export interface IRuleSection {
    title: string;
    content: string;
}

export interface IRuleTable {
    title: string;
    headers: string[];
    rows: string[][];
    footnote?: string;
}

export const CRITICAL_HITS_TABLE: IRuleTable = {
    title: "Determining Critical Hits (p. 50)",
    headers: ["2D6", "'Mech*", "ProtoMech", "Vehicle"],
    rows: [
        ["2",  "Ammo Hit",              "Weapon Hit",      "Ammo Hit"],
        ["3",  "Engine Hit",            "Weapon Hit",      "Crew Stunned"],
        ["4",  "Fire Control Hit",      "Fire Control Hit","Fire Control Hit"],
        ["5",  "No Critical Hit",       "MP Hit",          "Fire Control Hit"],
        ["6",  "Weapon Hit",            "No Critical Hit", "No Critical Hit"],
        ["7",  "MP Hit",                "MP Hit",          "No Critical Hit"],
        ["8",  "Weapon Hit",            "No Critical Hit", "No Critical Hit"],
        ["9",  "No Critical Hit",       "MP Hit",          "Weapon Hit"],
        ["10", "Fire Control Hit",      "Unit Destroyed",  "Weapon Hit"],
        ["11", "Engine Hit",            "Weapon Hit",      "Crew Killed"],
        ["12", "Unit Destroyed",        "Weapon Hit",      "Engine Hit"],
    ],
    footnote: "* Roll twice for critical hits on IndustrialMechs, and apply both critical hits.",
};

export const QUICKSTART_RULES: IRuleSection[] = [
    {
        title: "Movement",
        content: "Each 'Mech has a Walk MP and a Run MP. During the Movement Phase, a 'Mech may Walk or Run (and optionally Jump). Walking costs 1 MP per hex, Running costs 1 MP per hex but adds +1 to the Target Number for enemies shooting at you. Jumping uses Jump MP and adds +1 TMM per hex jumped (max +3). A 'Mech may not move more than its Run MP (or Jump MP for jumping).",
    },
    {
        title: "Attacking",
        content: "To determine if an attack hits, roll 2D6 and compare to the Target Number (TN). The base TN is the attacker's Skill rating. Add modifiers for range (Short +0, Medium +1, Long +2, Extreme +3), movement of the target (+1 to +3 based on TMM), and other modifiers. If the roll equals or exceeds the TN, the attack hits.",
    },
    {
        title: "Damage",
        content: "Alpha Strike uses a simplified damage system. Each weapon has a Short/Medium/Long damage value. When a hit is scored, apply the damage for the appropriate range band. Damage is applied first to Armor, then to Structure. When all Structure is gone, the unit is Destroyed.",
    },
    {
        title: "Heat",
        content: "Some 'Mechs generate Heat when attacking. Heat is tracked on the Heat Scale. At Heat 1+, the unit suffers -2 inch movement per heat level. At Heat 3+, the unit must make a Shutdown roll (roll 2D6: 4+ stays on, 1-3 shuts down). Shutdown 'Mechs can be targeted freely.",
    },
    {
        title: "Critical Hits",
        content: "When a 'Mech takes Structure damage, roll on the Critical Hits Table. Results include Weapon Hit (lose one weapon), Engine Hit (lose movement), Fire Control Hit (+2 to-hit), MP Hit (halve movement), Ammo Hit (roll on Ammo Explosion table), or Unit Destroyed.",
    },
];

export const TO_HIT_MODIFIERS: IRuleTable = {
    title: "To-Hit Modifiers",
    headers: ["Condition", "Modifier"],
    rows: [
        ["Attacker Skill (Green)",  "4"],
        ["Attacker Skill (Regular)","3"],
        ["Attacker Skill (Veteran)","2"],
        ["Attacker Skill (Elite)",  "1"],
        ["Range: Short",            "+0"],
        ["Range: Medium",           "+1"],
        ["Range: Long",             "+2"],
        ["Range: Extreme",          "+3"],
        ["Target TMM 1",            "+1"],
        ["Target TMM 2",            "+2"],
        ["Target TMM 3",            "+3"],
        ["Target TMM 4+",           "+4"],
        ["Running target",          "+1"],
        ["Jumping target",          "+1 per hex (max +3)"],
        ["Attackermoved",           "+0 (already in TMM)"],
        ["Partial Cover",          "+1"],
        ["Prone target (mech)",    "-2"],
    ],
};
