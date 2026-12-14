import { libraryRequest, json, readInput } from "@/infrastructure/library/http";
import { qrRepository } from "@/infrastructure/library/repository";
import { createQRFolder } from "@/application/qr-library";
export async function GET(request: Request) { return libraryRequest(request, async owner => json(await qrRepository.listFolders(owner))); }
export async function POST(request: Request) { return libraryRequest(request, async owner => json(await createQRFolder(qrRepository, owner, await readInput(request)), 201)); }
