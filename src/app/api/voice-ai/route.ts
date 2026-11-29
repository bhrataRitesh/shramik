import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { transcript, language = "en" } = await request.json();

    if (!transcript || transcript.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: "No voice transcript received" },
        { status: 400 }
      );
    }

    const lower = transcript.toLowerCase();

    // Extract name (e.g. "my name is Rajesh", "I am Sunil", "name is Priya Sharma")
    let extractedName = "";
    const nameMatch = transcript.match(
      /(?:my\s+name\s+is|i\s+am|i'm|this\s+is|name\s+is)\s+([A-Za-z]+(?:\s+[A-Za-z]+)?)(?=\s+(?:and|with|i\b|having|from|charges?|charging|for|\d)|[,.]|$)/i
    );
    if (nameMatch?.[1]) {
      extractedName = nameMatch[1]
        .trim()
        .replace(/\b\w/g, (c: string) => c.toUpperCase());
    }

    // Intelligent trade mapping (English + common Hindi/Hinglish terms)
    let detectedTrade = "helper";
    let detectedCategoryLabel = "General Helper & Construction Labor";
    const detectedSkills: string[] = [];

    if (
      lower.includes("mason") ||
      lower.includes("brick") ||
      lower.includes("tile") ||
      lower.includes("plaster") ||
      lower.includes("rajmistri") ||
      lower.includes("mistri")
    ) {
      detectedTrade = "mason";
      detectedCategoryLabel = "Mason & Tile Fitter";
      detectedSkills.push("Bricklaying", "Tile Fitting", "Plastering");
    } else if (
      lower.includes("carpenter") ||
      lower.includes("wood") ||
      lower.includes("furniture") ||
      lower.includes("door") ||
      lower.includes("badhai")
    ) {
      detectedTrade = "carpenter";
      detectedCategoryLabel = "Carpenter & Woodworker";
      detectedSkills.push("Furniture Crafting", "Door Fitting", "Laminate Work");
    } else if (
      lower.includes("electric") ||
      lower.includes("wiring") ||
      lower.includes("inverter") ||
      lower.includes("switch") ||
      lower.includes("bijli")
    ) {
      detectedTrade = "electrician";
      detectedCategoryLabel = "Electrician & Wireman";
      detectedSkills.push("Home Wiring", "Inverter Setup", "MCB Troubleshooting");
    } else if (
      lower.includes("paint") ||
      lower.includes("putty") ||
      lower.includes("polish") ||
      lower.includes("waterproof") ||
      lower.includes("rang")
    ) {
      detectedTrade = "painter";
      detectedCategoryLabel = "Painter & Polisher";
      detectedSkills.push("Putty Finish", "Roller Painting", "Waterproofing");
    } else if (
      lower.includes("plumber") ||
      lower.includes("pipe") ||
      lower.includes("leak") ||
      lower.includes("sanitary") ||
      lower.includes("nal")
    ) {
      detectedTrade = "plumber";
      detectedCategoryLabel = "Plumber & Sanitary Specialist";
      detectedSkills.push("Pipe Fitting", "Bathroom Sanitaryware", "Leakage Repair");
    } else if (
      lower.includes("weld") ||
      lower.includes("iron") ||
      lower.includes("grill") ||
      lower.includes("gate") ||
      lower.includes("fabricat")
    ) {
      detectedTrade = "welder";
      detectedCategoryLabel = "Welder & Fabricator";
      detectedSkills.push("Arc Welding", "Grill Fabrication", "Iron Work");
    } else if (
      lower.includes("thekedar") ||
      lower.includes("contractor") ||
      lower.includes("crew") ||
      lower.includes("team")
    ) {
      detectedTrade = "thekedar";
      detectedCategoryLabel = "Contractor & Construction Crew";
      detectedSkills.push("Crew Management", "Slab Casting", "Complete Building Structure");
    } else {
      // Detect any custom/non-standard role mentioned (e.g. "software developer", "ac technician", "driver")
      const customRoleMatch = transcript.match(
        /\b([A-Za-z]+\s+(?:developer|engineer|technician|mechanic|operator|driver|fitter|designer|helper|worker)|driver|mechanic|technician|cleaner|cook|guard)\b/i
      );
      if (customRoleMatch?.[1]) {
        const formattedRole = customRoleMatch[1]
          .trim()
          .replace(/\b\w/g, (c: string) => c.toUpperCase());
        detectedCategoryLabel = formattedRole;
        detectedSkills.push(formattedRole);
      }
    }

    // Extract daily wage rate (supports "500 charges", "charge 500", "₹500", "500 rupees", or standalone 3-4 digit number)
    let extractedWage = 800;
    const explicitWageMatch =
      transcript.match(/(?:₹|rs\.?|inr)\s*(\d{3,5})/i) ||
      transcript.match(/(\d{3,5})\s*(?:rupees|rs\.?|inr|charges?|charge|daily|per\s*day|\/day|wage|rate)/i) ||
      transcript.match(/(?:charges?|rate|wage|salary)\s*(?:is|of|:)?\s*(?:₹|rs\.?)?\s*(\d{3,5})/i);

    if (explicitWageMatch?.[1]) {
      extractedWage = parseInt(explicitWageMatch[1], 10);
    } else {
      const fallbackNum = transcript.match(/\b(\d{3,4})\b/);
      if (fallbackNum?.[1]) {
        const val = parseInt(fallbackNum[1], 10);
        if (val >= 100 && val <= 9999) {
          extractedWage = val;
        }
      }
    }

    // Extract experience
    let extractedExp = 5;
    const expMatch = transcript.match(/(\d{1,2})\+?\s*(?:years?|yrs?|saal)/i);
    if (expMatch?.[1]) {
      extractedExp = parseInt(expMatch[1], 10);
    }

    return NextResponse.json({
      success: true,
      data: {
        rawTranscript: transcript,
        language: "en",
        parsedProfile: {
          name: extractedName || undefined,
          tradeCategory: detectedTrade,
          categoryLabel: detectedCategoryLabel,
          suggestedTitle: `Skilled ${detectedCategoryLabel.split("/")[0].trim()} with ${extractedExp}+ Years Experience`,
          dailyWageRate: extractedWage,
          experienceYears: extractedExp,
          skills: detectedSkills.length ? detectedSkills : ["General Skilled Labor"],
          summary: `${extractedName ? extractedName + " — " : ""}Artisan profile structured via Shramik Voice AI. Specializes in ${detectedCategoryLabel} with ${extractedExp}+ years experience and a daily rate of ₹${extractedWage}.`,
        },
      },
    });
  } catch (error) {
    console.error("Voice AI parsing error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to parse voice transcript" },
      { status: 500 }
    );
  }
}
