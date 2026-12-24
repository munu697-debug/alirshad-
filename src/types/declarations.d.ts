declare module "*.css";
declare module "*.scss";
declare module "*.sass";
declare module "*.less";

declare module "page-flip" {
  export class PageFlip {
    constructor(element: HTMLElement, settings?: Record<string, unknown>);
    loadFromHTML(items: NodeListOf<HTMLElement> | HTMLElement[]): void;
    on(eventName: string, callback: (e: { data?: number }) => void): void;
    flipNext(corner?: "top" | "bottom"): void;
    flipPrev(corner?: "top" | "bottom"): void;
    turnToPage(pageNum: number): void;
    destroy(): void;
  }
}
