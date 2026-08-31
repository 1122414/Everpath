import { requireCompletedProfile } from "@/features/auth/queries";
import { PlatformWorkspace } from "@/features/platform/platform-workspace";
import { getCompanionPlatformData,getExtensionPlatformData,getLibraryPlatformData,getPlatformPaths } from "@/features/platform/queries";
import type { CompanionPlatformData,ExtensionPlatformData,LibraryPlatformData,PlatformPath } from "@/features/platform/types";

const EMPTY_LIBRARY:LibraryPlatformData={versions:[],ownVersions:[],listings:[],adoptedVersionIds:[]};
const EMPTY_EXTENSION:ExtensionPlatformData={definitions:[],grants:[],proposals:[]};
const EMPTY_COMPANION:CompanionPlatformData={definitions:[],grants:[],suggestions:[],audits:[]};

export default async function PlatformPage(){const profile=await requireCompletedProfile();const[libraryResult,pathsResult,extensionResult,companionResult]=await Promise.allSettled([getLibraryPlatformData(profile.id),getPlatformPaths(profile.id),getExtensionPlatformData(profile.id),getCompanionPlatformData(profile.id)]);const issues:string[]=[];if(libraryResult.status==="rejected")issues.push("Library 与 Marketplace");if(pathsResult.status==="rejected")issues.push("Path 授权范围");if(extensionResult.status==="rejected")issues.push("Extension");if(companionResult.status==="rejected")issues.push("Companion 与审计");const library=libraryResult.status==="fulfilled"?libraryResult.value:EMPTY_LIBRARY;const paths:PlatformPath[]=pathsResult.status==="fulfilled"?pathsResult.value:[];const extension=extensionResult.status==="fulfilled"?extensionResult.value:EMPTY_EXTENSION;const companion=companionResult.status==="fulfilled"?companionResult.value:EMPTY_COMPANION;return <div className="grid gap-5"><header><h1 className="text-3xl font-semibold tracking-tight">万径</h1><p className="mt-1 text-sm text-[var(--text-secondary)]">发现、发布与连接；私人档案默认不出现在目录中。</p></header><PlatformWorkspace library={library} paths={paths} extension={extension} companion={companion} issues={issues}/></div>}
