import { ILivIndexPlaces } from ".";
import { ReraProject } from "./rera-project";

export interface IMedia {
  _id: string;
  type: "image" | "video" | "document";
  image?: {
    url: string;
    tags: string[];
    caption?: string;
    sequence?: number;
  };
  isPreview: boolean;
  hasWatermark: boolean;
  video?: {
    url?: string;
    tags: string[];
    caption?: string;
    bunnyVideoId?: string;
    bunnyTitle?: string;
    status?: string;
    directPlayUrl?: string;
    hlsUrl?: string;
    thumbnailUrl?: string;
    previewUrl?: string;
    isYoutube?: boolean;
    youtubeUrl?: string;
    isVimeo?: boolean;
    vimeoUrl?: string;
    bunnyLibraryId?: number;
  };
  document?: {
    name: string;
    url: string;
    documentType: "brochure" | "project-specs";
  };
}

export interface IInfo {
  _id: string;
  name: string;
  aliases?: string;
  location: {
    _id: string;
    mapLink: string;
    lat: number;
    lng: number;
  };
  externalWebsites: string;
  configWithPricing: string;
  financialPlan: string;
  amenities: string;
  otherPhasesRera: string;
  developerId?: string;
  homeType: Array<
    | "farmland"
    | "plot"
    | "villa"
    | "rowhouse"
    | "villament"
    | "apartment"
    | "penthouse"
  >;
  status:
    | "new"
    | "basic-details-ready"
    | "data-populated"
    | "data-verified"
    | "report-ready"
    | "report-verified"
    | "disabled";
  reraNumber?: string;
  reraProjectId: string | ReraProject;
  corridors?: {
    corridorId: string;
    haversineDistance: number;
  };
  refinedContent: any;
  unitConfigWithPricing: Array<{
    _id?: string;
    config: string;
    price: number;
    sizeBuiltup?: number;
    floorplans: string[];
    type: string;
  }>;
  layout?: {
    unitCount?: number;
    landArea?: number;
    openArea?: number;
  };
  rate: {
    minimumUnitCost: number;
    minimumUnitSize: number;
  };
  statusComment?: {
    comments: Array<{
      text: string;
      resolved: boolean;
    }>;
  };
  reportStatus?: {
    status?:
      | 'pre-processing'
      | 'pre-processed'
      | 'pre-processing-error'
      | 'report-processing'
      | 'report-processed'
      | 'report-processing-error';
    comments?: string;
    reportId?: string;
    lastUpdated?: string;
  };
}

export interface ILand {
  _id: string;
  total_area: string;
  plantation: string;
  irrigation: string;
  water_bodies: string;
  others: string;
}

export interface IPlots {
  _id: string;
  size_mix: string;
  facing_mix: string;
  shape_mix: string;
  plots_list: string;
  villa: string;
  cost_range: string;
  others: string;
}

export interface IConnectivity {
  _id: string;
  roads: string;
  towns: string;
  schools: string;
  hospital: string;
  airport: string;
  others: string;
}

export interface IClimate {
  _id: string;
  rainfall: string;
  temperature: string;
  humidity: string;
  others: string;
}

export interface IBasicInfra {
  _id: string;
  electricity: string;
  water_supply: string;
  pathways: string;
  security: string;
  others: string;
}

export interface IAmenities {
  _id: string;
  sports_external: string;
  swimming_pool: string;
  clubhouse: string;
  kids: string;
  parks: string;
  parking: string;
  others: string;
}

export interface ITeam {
  _id: string;
  partners: string;
  experience: string;
  others: string;
}

export interface IUI {
  description: string;
  oneLiner: string;
  projectDetails: string;
  costingDetails: string;
  statusDetails: string;
  landDetails: string;
  builderDetails: string;
  amenitiesSummary: string;
  categories: string[];
}

interface ExtrinsicDriverCoefficients {
  proximityCoeffecient: number;
  countCoeffecient: number;
  triggerCoeffecient: number;
  timelineCoeffecient: number;
}

export interface ExtrinsicDriver {
  score: number;
  place: ILivIndexPlaces;
  distance: number;
  summary: string;
  coefficients: ExtrinsicDriverCoefficients;
}

interface IntrinsicDriverCoefficients {
  craftCoeffecient: number;
  builderCoeffecient: number;
}

interface IntrinsicDriver {
  coefficients: IntrinsicDriverCoefficients;
}

export interface LivIndexScore {
  score: number;
  summary: string;
  extrinsicDrivers: ExtrinsicDriver[];
  intrinsicDriver: IntrinsicDriver[];
}

export interface Project {
  _id: string;
  info: IInfo;
  media: IMedia[];
  ui: IUI;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectField {
  dbField: string | string[];
  fieldDisplayName: string;
  fieldDescription: string;
  mustHave?: boolean;
  hide?: boolean;
  dependencies?: (string | string[])[];

  type?:
    | "single_select"
    | "text"
    | "multi_select"
    | "json"
    | "unit_config_list"
    | "date_month_year"
    | "external_websites";

  options?: { label: string; value: string }[];
}

interface Place {
  name: string;
  latLng: {
    lat: number;
    lng: number;
  };
  description: string;
}

interface SubLivestmentScore {
  placesList: Place[];
  score: number;
}

interface Livestment {
  livestmentScore: number;
  metroCityScore: SubLivestmentScore;
  tier2CityScore: SubLivestmentScore;
  touristCityScore: SubLivestmentScore;
  schoolsScore: SubLivestmentScore;
  hospitalsScore: SubLivestmentScore;
  airportScore: SubLivestmentScore;
  roadsScore: SubLivestmentScore;
}

export interface ProjectStructure {
  basicInfo: ProjectField[];
  layout: ProjectField[];
  otherDetails: ProjectField[];
}

// a row of the admin projects table (GET /projects/admin-list)
export interface AdminListProject extends Project {
  // its Brick360 entry, null when it was never processed
  lvnzyProjectId: string | null;
  reportExists: boolean;
  // the pillars and "pillar.criteria" its report is missing
  reportIssues: string[];
  // its project pipeline: running (no milestone yet while it waits its turn),
  // or the milestones whose latest run failed. null for neither.
  pipeline:
    | { status: "running"; milestone?: string }
    | { status: "error"; errors: { milestone: string; error: string }[] }
    | null;
}
