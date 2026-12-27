import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import LazyMap from "@/app/components/LazyMap";
import Map from "@/app/components/Map";

const map = vi.hoisted(() => ({ flyTo: vi.fn(), setView: vi.fn() }));

vi.mock("react-leaflet", () => ({
  MapContainer: ({
    children,
    center,
    zoom,
  }: {
    children: React.ReactNode;
    center: number[];
    zoom: number;
  }) => (
    <div
      data-testid="map"
      data-center={JSON.stringify(center)}
      data-zoom={zoom}
    >
      {children}
    </div>
  ),
  TileLayer: ({
    url,
    attribution,
    eventHandlers,
  }: {
    url: string;
    attribution: string;
    eventHandlers: { load: () => void };
  }) => (
    <button
      data-testid="tiles"
      data-url={url}
      data-attribution={attribution}
      onClick={eventHandlers.load}
    />
  ),
  Marker: ({ position }: { position: number[] }) => (
    <div data-testid="marker" data-position={JSON.stringify(position)} />
  ),
  useMap: () => map,
}));

describe("Map", () => {
  it("falls back to a world view when no centre is given", () => {
    render(<Map />);

    const map = screen.getByTestId("map");
    expect(map).toHaveAttribute("data-center", "[-12.04318,-77.02824]");
    expect(map).toHaveAttribute("data-zoom", "2");
    expect(screen.queryByTestId("marker")).not.toBeInTheDocument();
    expect(screen.getByTestId("tiles")).toHaveAttribute(
      "data-url",
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    );
  });

  it("zooms to and marks the given centre", () => {
    render(<Map center={[-10, -76]} />);

    const map = screen.getByTestId("map");
    expect(map).toHaveAttribute("data-center", "[-10,-76]");
    expect(map).toHaveAttribute("data-zoom", "4");
    expect(screen.getByTestId("marker")).toHaveAttribute(
      "data-position",
      "[-10,-76]",
    );
  });

  it("credits OpenStreetMap, as its tiles require", () => {
    render(<Map />);

    expect(screen.getByTestId("tiles").dataset.attribution).toContain(
      "https://www.openstreetmap.org/copyright",
    );
  });

  it("stays covered until its tiles have arrived", () => {
    render(<Map />);
    expect(screen.getByTestId("map-placeholder")).toHaveClass("shimmer");

    // Stands in for Leaflet's `load` event.
    fireEvent.click(screen.getByTestId("tiles"));

    expect(screen.getByTestId("map-placeholder")).toHaveClass("opacity-0");
    expect(screen.getByTestId("map-placeholder")).not.toHaveClass("shimmer");
  });

  it("flies to a newly picked centre, and back out once it is cleared", () => {
    const { rerender } = render(<Map />);
    expect(map.flyTo).not.toHaveBeenCalled();

    rerender(<Map center={[-10, -76]} />);
    expect(map.flyTo).toHaveBeenLastCalledWith([-10, -76], 4, {
      duration: 1.6,
    });

    rerender(<Map />);
    expect(map.flyTo).toHaveBeenLastCalledWith([-12.04318, -77.02824], 2, {
      duration: 1.6,
    });
    expect(map.flyTo).toHaveBeenCalledTimes(2);
  });

  it("jumps there instead for those who prefer less motion", () => {
    vi.spyOn(window, "matchMedia").mockReturnValue({
      matches: true,
    } as MediaQueryList);
    const { rerender } = render(<Map />);

    rerender(<Map center={[-10, -76]} />);

    expect(map.flyTo).not.toHaveBeenCalled();
    expect(map.setView).toHaveBeenCalledWith([-10, -76], 4, {
      animate: false,
    });
  });

  it("shows the placeholder while Leaflet itself is loading", async () => {
    render(<LazyMap />);

    expect(screen.getByTestId("map-placeholder")).toHaveClass("shimmer");
    expect(screen.queryByTestId("map")).not.toBeInTheDocument();
    expect(await screen.findByTestId("map")).toBeInTheDocument();
  });

  it("reads the URL off an asset object when the bundler builds one", async () => {
    // Turbopack hands back a StaticImageData object rather than a bare URL for
    // some assets; re-import the module with that shape to cover both.
    vi.resetModules();
    vi.doMock("leaflet/dist/images/marker-icon-2x.png", () => ({
      default: { src: "/marker-icon-2x.png" },
    }));
    vi.doMock("leaflet/dist/images/marker-icon.png", () => ({
      default: { src: "/marker-icon.png" },
    }));
    vi.doMock("leaflet/dist/images/marker-shadow.png", () => ({
      default: { src: "/marker-shadow.png" },
    }));

    await import("@/app/components/Map");
    const { Icon } = (await import("leaflet")).default;

    expect(Icon.Default.prototype.options.iconRetinaUrl).toBe(
      "/marker-icon-2x.png",
    );
    expect(Icon.Default.prototype.options.iconUrl).toBe("/marker-icon.png");
    expect(Icon.Default.prototype.options.shadowUrl).toBe(
      "/marker-shadow.png",
    );
  });
});
