import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Photo from "@/app/components/Photo";

const props = { alt: "Loft", sizes: "100vw" };

describe("Photo", () => {
  it("shimmers until the photo has loaded", () => {
    render(<Photo {...props} src="/loft.png" />);

    const placeholder = screen.getByTestId("photo-placeholder");
    expect(placeholder).toHaveClass("shimmer");
    expect(screen.getByAltText("Loft")).toHaveClass("opacity-0");

    fireEvent.load(screen.getByAltText("Loft"));

    expect(placeholder).not.toHaveClass("shimmer");
    expect(screen.getByAltText("Loft")).toHaveClass("opacity-100");
  });

  it("shimmers again when the photo is swapped for another", () => {
    const { rerender } = render(<Photo {...props} src="/loft.png" />);
    fireEvent.load(screen.getByAltText("Loft"));

    rerender(<Photo {...props} src="/cabin.png" />);

    expect(screen.getByTestId("photo-placeholder")).toHaveClass("shimmer");
    expect(screen.getByAltText("Loft")).toHaveClass("opacity-0");
  });

  it("does not fade in again on the way back to a page", () => {
    const { unmount } = render(<Photo {...props} src="/villa.png" />);
    fireEvent.load(screen.getByAltText("Loft"));
    unmount();

    const { rerender } = render(<Photo {...props} src="/villa.png" />);
    expect(screen.getByTestId("photo-placeholder")).not.toHaveClass("shimmer");
    expect(screen.getByAltText("Loft")).toHaveClass("opacity-100");

    // A larger copy of it is another file, which may not have been loaded.
    rerender(<Photo {...props} key="large" sizes="200vw" src="/villa.png" />);
    expect(screen.getByAltText("Loft")).toHaveClass("opacity-0");
  });

  it("only shimmers while the photo is unknown", () => {
    render(<Photo {...props} />);

    expect(screen.getByTestId("photo-placeholder")).toHaveClass("shimmer");
    expect(screen.queryByAltText("Loft")).not.toBeInTheDocument();
  });

  it("uses the stock picture for a listing without a photo", () => {
    render(<Photo {...props} src="" />);

    expect(screen.getByAltText("Loft")).toHaveAttribute(
      "src",
      "/placeholder-image.jpg",
    );
  });

  it("uses the stock picture when the photo cannot be loaded", () => {
    render(<Photo {...props} src="/gone.png" />);

    fireEvent.error(screen.getByAltText("Loft"));
    expect(screen.getByAltText("Loft")).toHaveAttribute(
      "src",
      "/placeholder-image.jpg",
    );

    fireEvent.load(screen.getByAltText("Loft"));
    expect(screen.getByTestId("photo-placeholder")).not.toHaveClass("shimmer");
  });

  it("shows the preview in place of the shimmer", () => {
    const { container } = render(
      <Photo {...props} src="/loft.png" preview="/loft-small.png" />,
    );

    expect(container.querySelector('img[src="/loft-small.png"]')).toHaveClass(
      "object-cover",
    );
    expect(screen.queryByTestId("photo-placeholder")).not.toBeInTheDocument();
  });

  it("waits for scroll unless told to load straight away", () => {
    const { rerender } = render(<Photo {...props} src="/loft.png" />);
    expect(screen.getByAltText("Loft")).toHaveAttribute("loading", "lazy");

    rerender(<Photo {...props} src="/loft.png" eager />);
    expect(screen.getByAltText("Loft")).toHaveAttribute("loading", "eager");
  });
});
