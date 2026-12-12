export {};
declare global {
  interface Window {
    StudyCopy: {
      mount(node: HTMLElement | null, subject: string, question: {
        questionNumber: number;
        questionBlocks: {kind:string}[];
        answerNumbers: number[];
      }, mine?: number): void;
    };
  }
}
