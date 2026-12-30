import { assertAdmin } from "@/src/lib/admin-api";
import { NextRequest } from "next/server";
import { updateAboutTeamMembersDisplayOrder } from "@/src/lib/admin-about-team";
import type { AboutTeamMemberDisplayOrderPayload, ApiResponse } from "@/src/types/admin-api";

export async function POST(request: NextRequest) {
  const unauthorized = await assertAdmin();
  if (unauthorized) return unauthorized;

  try {
    const body = (await request.json()) as AboutTeamMemberDisplayOrderPayload;
    if (!Array.isArray(body.items)) {
      return Response.json(
        {
          success: false,
          data: null,
          message: "Items array is required.",
          error: "Items array is required.",
        } satisfies ApiResponse<null>,
        { status: 400 },
      );
    }

    await updateAboutTeamMembersDisplayOrder(body.items);
    return Response.json({
      success: true,
      data: null,
      message: "Display order updated successfully.",
      error: null,
    } satisfies ApiResponse<null>);
  } catch (error) {
    return Response.json(
      {
        success: false,
        data: null,
        message: "Failed to update display order.",
        error: error instanceof Error ? error.message : "Internal Server Error",
      } satisfies ApiResponse<null>,
      { status: 500 },
    );
  }
}
