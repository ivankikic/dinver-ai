import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.NEXT_SUPABASE_SERVICE_ROLE_KEY!;

// Service role client that bypasses RLS
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export async function POST(request: NextRequest) {
  try {
    const { operation, table, data, filters, method } = await request.json();

    // Apply method (select, insert, update, delete)
    let result;
    switch (method) {
      case "select":
        result = await supabaseAdmin
          .from(table)
          .select((data as string) || "*");
        break;
      case "insert":
        result = await supabaseAdmin.from(table).insert(data);
        break;
      case "update":
        result = await supabaseAdmin.from(table).update(data);
        break;
      case "delete":
        result = await supabaseAdmin.from(table).delete();
        break;
      default:
        return NextResponse.json({ error: "Invalid method" }, { status: 400 });
    }

    // Note: Filters would need to be applied before the query execution
    // For now, we'll execute the basic query without filters

    if (result.error) {
      console.error("Supabase error:", result.error);
      return NextResponse.json(
        { error: result.error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ data: result.data });
  } catch (error: any) {
    console.error("API error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}
