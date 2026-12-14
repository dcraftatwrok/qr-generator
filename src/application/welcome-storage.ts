import type { AssetStorage } from './asset-storage';
import type { WelcomeScreenConfig } from '@/domain/welcome-screen';
import { assertImageOwned } from "./image-storage";
export async function assertWelcomeImageOwned(storage:AssetStorage,owner:string,welcome?:WelcomeScreenConfig){
 return assertImageOwned(storage,owner,welcome?.image);
}
