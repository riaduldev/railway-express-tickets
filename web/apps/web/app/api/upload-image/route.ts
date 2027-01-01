interface UploadImageRequestBody {
  image: string;
}

const IMGBB_UPLOAD_URL = "https://api.imgbb.com/1/upload";

export async function POST(request: Request) {
  let body: UploadImageRequestBody | null = null;
  try {
    body = (await request.json()) as UploadImageRequestBody;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const image = body?.image;
  if (typeof image !== "string" || image.length === 0) {
    return Response.json({ error: "Missing image." }, { status: 400 });
  }

  // The ImageBB API expects the raw base64 payload, without the "data:image/...;base64," prefix.
  const base64 = image.includes(",") ? image.slice(image.indexOf(",") + 1) : image;

  const apiKey = process.env.IMAGEBB_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "Image upload is not configured." }, { status: 500 });
  }

  const formData = new FormData();
  formData.append("key", apiKey);
  formData.append("image", base64);
  formData.append("name", "railline-signup");

  try {
    const response = await fetch(IMGBB_UPLOAD_URL, { method: "POST", body: formData });
    if (!response.ok) {
      return Response.json({ error: "Image upload failed." }, { status: 502 });
    }
    const json = (await response.json()) as { data?: { url?: unknown } };
    const url = json?.data?.url;
    if (typeof url !== "string" || url.length === 0) {
      return Response.json({ error: "Image upload failed." }, { status: 502 });
    }
    return Response.json({ url });
  } catch {
    return Response.json({ error: "Image upload failed." }, { status: 502 });
  }
}
