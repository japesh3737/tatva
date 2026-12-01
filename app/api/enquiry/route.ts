import { NextResponse } from "next/server";
import { EnquiryVertical, getVerticalLabel, getVerticalTag } from "@/lib/spaces";
import { forwardToWeb3Forms, generateReferenceId } from "@/lib/submissions";

const VALID_VERTICALS: EnquiryVertical[] = [
  "virtual-addresses",
  "coworking-spaces",
  "meeting-rooms",
  "private-offices",
  "interior-design",
];

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      vertical,
      fullName,
      email,
      phone,
      companyName,
      city,
      microMarket,
      spaceSlug,
      spaceName,
      verticalDetails,
      notes,
    } = body ?? {};

    if (!vertical || !VALID_VERTICALS.includes(vertical)) {
      return NextResponse.json(
        { success: false, message: "Please select a valid space vertical." },
        { status: 400 }
      );
    }

    if (
      typeof fullName !== "string" ||
      !fullName.trim() ||
      typeof email !== "string" ||
      !email.includes("@") ||
      typeof phone !== "string" ||
      !phone.trim()
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Full name, valid email, and phone number are required.",
        },
        { status: 400 }
      );
    }

    const referenceId = generateReferenceId("ENQ");
    const verticalTag = getVerticalTag(vertical);
    const verticalLabel = getVerticalLabel(vertical);

    const forwardResult = await forwardToWeb3Forms({
      subject: `[${verticalTag}] New Enquiry (${referenceId}) - ${fullName.trim()}`,
      "Reference ID": referenceId,
      "Vertical Tag": verticalTag,
      Vertical: verticalLabel,
      "Full Name": fullName.trim(),
      Email: email.trim(),
      Phone: phone.trim(),
      Company: companyName || "Not provided",
      City: city || "Not specified",
      "Micro-Market": microMarket || "Open",
      "Space Slug": spaceSlug || "General vertical enquiry",
      "Space Name": spaceName || "Open to curated recommendations",
      ...(typeof verticalDetails === "object" && verticalDetails !== null
        ? verticalDetails
        : {}),
      Notes: notes || "",
    });

    if (forwardResult.reason === "upstream_error") {
      return NextResponse.json(
        {
          success: false,
          message:
            forwardResult.message || "Unable to deliver enquiry notification.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      referenceId,
      verticalTag,
      verticalLabel,
      deliveredExternally: forwardResult.delivered,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid enquiry request payload." },
      { status: 400 }
    );
  }
}
