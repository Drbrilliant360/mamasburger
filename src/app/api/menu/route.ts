import { getDb } from "@/server/db";
import { route } from "@/server/http";
import { getMenu, menuResponse } from "@/server/menu";

export const dynamic = "force-dynamic";

export const GET = route((request) => menuResponse(request, getMenu(getDb())));
