export type ViewProps = {
  name: string;
  url: string;
  zoom: number;
  onReady: () => void;
  onError: () => void;
};
