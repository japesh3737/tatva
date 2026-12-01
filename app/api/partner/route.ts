import { NextResponse } from "next/server";
import { VerticalSlug, getVerticalTag } from "@/lib/spaces";
import { forwardToWeb3Forms, generateReferenceId } from "@/lib/submissions";

const VALID_SPACE_VERTICALS: VerticalSlug[] = [
  "virtual-addresses",
  "coworking-spaces",
  "meeting-rooms",
  "private-offices",
];

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      contactName,
      roleTitle,
      organizationName,
      email,
      phone,
      city,
      propertyAddress,
      verticals,
      capacitySummary,
      websiteUrl,
      spaceHighlights,
    } = body ?? {};

    if (
      typeof contactName !== "string" ||
      !contactName.trim() ||
      typeof organizationName !== "string" ||
      !organizationName.trim() ||
      typeof email !== "string" ||
      !email.includes("@") ||
      typeof phone !== "string" ||
      !phone.trim() ||
      typeof propertyAddress !== "string" ||
      !propertyAddress.trim()
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Contact name, organization, email, phone, and property address are required.",
        },
        { status: 400 }
      );
    }

    const filteredVerticals: VerticalSlug[] = Array.isArray(verticals)
      ? verticals.filter((v): v is VerticalSlug =>
          VALID_SPACE_VERTICALS.includes(v)
        )
      : [];

    if (filteredVerticals.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Select at least one space vertical.",
        },
        { status: 400 }
      );
    }

    const referenceId = generateReferenceId("PTR");
    const verticalTags = filteredVerticals.map((v) => getVerticalTag(v));

    const forwardResult = await forwardToWeb3Forms({
      subject: `[PARTNER_APPLICATION] ${organizationName.trim()} (${referenceId})`,
      "Reference ID": referenceId,
      "Partner Vertical Tags": verticalTags.join(", "),
      "Contact Name": contactName.trim(),
      Role: roleTitle || "Not specified",
      Organization: organizationName.trim(),
      Email: email.trim(),
      Phone: phone.trim(),
      City: city || "Not specified",
      "Property Address": propertyAddress.trim(),
      "Capacity Summary": capacitySummary || "Not specified",
      "Website / Link": websiteUrl || "None provided",
      Highlights: spaceHighlights || "",
    });

    if (forwardResult.reason === "upstream_error") {
      return NextResponse.json(
        {
          success: false,
          message:
            forwardResult.message || "Unable to submit partner application.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      referenceId,
      verticalTags,
      deliveredExternally: forwardResult.delivered,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid partner application payload." },
      { status: 400 }
    );
  }
}
