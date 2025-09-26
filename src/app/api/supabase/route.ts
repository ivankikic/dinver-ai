import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.NEXT_SUPABASE_SERVICE_ROLE_KEY!;

// Service role client that bypasses RLS
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export async function POST(request: NextRequest) {
  try {
    const { operation, table, data, filters, method } = await request.json();

    let query = supabaseAdmin.from(table);

    // Apply method (select, insert, update, delete)
    switch (method) {
      case "select":
        query = query.select(data || "*");
        break;
      case "insert":
        query = query.insert(data);
        break;
      case "update":
        query = query.update(data);
        break;
      case "delete":
        query = query.delete();
        break;
      default:
        return NextResponse.json({ error: "Invalid method" }, { status: 400 });
    }

    // Apply filters
    if (filters) {
      for (const filter of filters) {
        const { column, operator, value } = filter;
        switch (operator) {
          case "eq":
            query = query.eq(column, value);
            break;
          case "in":
            query = query.in(column, value);
            break;
          case "order":
            query = query.order(column, value);
            break;
          default:
            query = query.filter(column, operator, value);
        }
      }
    }

    const result = await query;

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
