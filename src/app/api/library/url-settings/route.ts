import { libraryRequest, json } from "@/infrastructure/library/http";
import { supportsCustomURL } from "@/infrastructure/library/url-settings";
export async function GET(request: Request) {
  return libraryRequest(request, async () => json({ supportsCustomURL: await supportsCustomURL() }));
}
