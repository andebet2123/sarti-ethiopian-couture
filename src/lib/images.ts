// Brand photography (pointers saved in src/assets/*.asset.json).
import designer01 from "@/assets/sarti-designer-01.jpg.asset.json";
import designer02 from "@/assets/sarti-designer-02.jpg.asset.json";
import designer03 from "@/assets/sarti-designer-03.jpg.asset.json";
import designer04 from "@/assets/sarti-designer-04.jpg.asset.json";
import designer05 from "@/assets/sarti-designer-05.jpg.asset.json";

export const IMAGES = {
  hero: "/__l5e/assets-v1/c515db72-aca8-4c9a-82a6-6a1d1c56e926/sartis-hero.jpg",
  designer: "/__l5e/assets-v1/2d3dc008-874f-462b-9b8a-8ee035bf01da/sartis-designer.jpg",
  craft: "/__l5e/assets-v1/8d9d9666-25bd-4289-be94-91299dacb033/sartis-craft.jpg",
  birthday: "/__l5e/assets-v1/41cd5b56-6261-4041-a7b3-aca703d587af/sartis-birthday-gift.jpg",
  fabrics: "/__l5e/assets-v1/c162f9e3-efcd-4591-889a-fd766c3275fa/sartis-gallery-fabrics.jpg",
  fitting: "/__l5e/assets-v1/605ca23c-29ba-479e-abc7-34ff6426439d/sartis-gallery-fitting.jpg",
  runway: "/__l5e/assets-v1/77b8bed6-62ed-4a13-9007-61922a8c5880/sartis-gallery-runway.jpg",
} as const;

/** Real photos of Sarti wearing pieces made in the atelier. */
export const DESIGNER_PHOTOS = [
  designer01.url,
  designer02.url,
  designer03.url,
  designer04.url,
  designer05.url,
] as const;
