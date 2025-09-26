import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.NEXT_SUPABASE_SERVICE_ROLE_KEY!;

// Service role client that bypasses RLS
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export async function POST(request: NextRequest) {
  try {
    const { operation, table, data, filters, method } = await request.json();

    // Helper function to apply filters
    const applyFilters = (query: any) => {
      if (!filters || !Array.isArray(filters)) return query;

      filters.forEach(
        (filter: { column: string; operator: string; value: any }) => {
          switch (filter.operator) {
            case "eq":
              query = query.eq(filter.column, filter.value);
              break;
            case "neq":
              query = query.neq(filter.column, filter.value);
              break;
            case "gt":
              query = query.gt(filter.column, filter.value);
              break;
            case "gte":
              query = query.gte(filter.column, filter.value);
              break;
            case "lt":
              query = query.lt(filter.column, filter.value);
              break;
            case "lte":
              query = query.lte(filter.column, filter.value);
              break;
            case "like":
              query = query.like(filter.column, filter.value);
              break;
            case "ilike":
              query = query.ilike(filter.column, filter.value);
              break;
            case "in":
              query = query.in(filter.column, filter.value);
              break;
            case "is":
              query = query.is(filter.column, filter.value);
              break;
            default:
              console.warn(`Unknown filter operator: ${filter.operator}`);
          }
        }
      );
      return query;
    };

    // Apply method (select, insert, update, delete)
    let result;
    switch (method) {
      case "select":
        let selectQuery = supabaseAdmin
          .from(table)
          .select((data as string) || "*");
        selectQuery = applyFilters(selectQuery);
        result = await selectQuery;
        break;
      case "insert":
        result = await supabaseAdmin.from(table).insert(data);
        break;
      case "update":
        let updateQuery = supabaseAdmin.from(table).update(data);
        updateQuery = applyFilters(updateQuery);
        result = await updateQuery;
        break;
      case "delete":
        let deleteQuery = supabaseAdmin.from(table).delete();
        deleteQuery = applyFilters(deleteQuery);
        result = await deleteQuery;
        break;
      default:
        return NextResponse.json({ error: "Invalid method" }, { status: 400 });
    }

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
