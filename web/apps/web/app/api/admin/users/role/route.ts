import { ObjectId } from "mongodb";
import { auth } from "@/lib/auth";
import { db } from "@/lib/auth";
import { getUserRole, isUserRole } from "@/lib/auth-roles";

type RoleUpdateBody = {
  userId?: unknown;
  role?: unknown;
};

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const callerRole = getUserRole(session.user);
  if (callerRole !== "admin") {
    return Response.json({ error: "Forbidden." }, { status: 403 });
  }

  let body: RoleUpdateBody;
  try {
    body = (await request.json()) as RoleUpdateBody;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { userId, role } = body;
  if (typeof userId !== "string" || userId.trim().length === 0) {
    return Response.json({ error: "A valid userId is required." }, { status: 400 });
  }
  if (!isUserRole(role) || (role !== "passenger" && role !== "operator" && role !== "admin")) {
    return Response.json({ error: "A valid role is required." }, { status: 400 });
  }

  // Update only the role field. Never trust client-provided role for authorization.
  // Better Auth's Mongo adapter stores users in the "user" collection.
  const collection = db.collection("user");
  const id = userId.trim();

  // Support both string IDs and ObjectId IDs depending on adapter storage.
  const filter = ObjectId.isValid(id)
    ? { $or: [{ id }, { _id: new ObjectId(id) }] }
    : { id };

  const result = await collection.updateOne(filter, { $set: { role } });
  if (result.matchedCount === 0) {
    return Response.json({ error: "User not found." }, { status: 404 });
  }

  return Response.json({ ok: true, userId: id, role });
}
