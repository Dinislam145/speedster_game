import type { RoadConfig, RoadProfile } from '../road/profile.js';
import type { RoadFragment } from '../road/types.js';
import type { RoadStyle } from '../road/view/road-renderer.js';
import type { FragmentView, FragmentViewContext } from '../world/fragment-view.js';

export interface VisibilityConfig {
    readonly fogEnd: number;
    readonly depthBeyondEdge: number;
}
export interface LocationContext {
    readonly seed: number;
    readonly profile: RoadProfile;
}
export interface LocationDefinition {
    readonly id: string;
    readonly name: string;
    readonly preview: string;
    readonly road: RoadConfig;
    readonly visibility: VisibilityConfig;
    readonly checkpoints?: Readonly<Record<string, number>>;
    probe?(): string;
    previewSkyEffect?(): void;
    loadFonts?(): Promise<void>;
    loadAssets(): Promise<void>;
    prepareArt(profile: RoadProfile): void;
    create(context: LocationContext): LocationInstance;
}
export interface LocationInstance {
    applyEnvironment(): void;
    roadStyle(fragment: RoadFragment): RoadStyle;
    populateFragment(fragment: FragmentView, context: FragmentViewContext): void;
    dispose(): void;
}
