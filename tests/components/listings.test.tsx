import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ListingCard from "@/app/components/listings/ListingCard";
import ListingCategory from "@/app/components/listings/ListingCategory";
import ListingHead from "@/app/components/listings/ListingHead";
import ListingInfo from "@/app/components/listings/ListingInfo";
import ListingPhoto from "@/app/components/listings/ListingPhoto";
import ListingReservation from "@/app/components/listings/ListingReservation";
import useOpenedPhoto from "@/app/hooks/useOpenedPhoto";
import { makeListing, makeReservation, makeUser } from "../helpers/factories";

// Outside of a browser transition the name never reaches the DOM, so the
// wrapper is replaced by one that exposes it.
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  ViewTransition: ({
    name,
    update,
    children,
  }: {
    name?: string;
    update?: string;
    children: React.ReactNode;
  }) => (
    <div data-transition={name ?? ""} data-update={update}>
      {children}
    </div>
  ),
}));

vi.mock("@/app/components/Map", () => ({
  default: ({ center }: { center?: number[] }) => (
    <div data-testid="map" data-center={JSON.stringify(center ?? null)} />
  ),
}));

vi.mock("react-date-range", () => ({
  DateRange: ({
    onChange,
    disabledDates,
  }: {
    onChange: (value: { selection: { key: string } }) => void;
    disabledDates: Date[];
  }) => (
    <button
      data-testid="date-range"
      data-disabled-count={disabledDates.length}
      onClick={() => onChange({ selection: { key: "selection" } })}
    >
      pick dates
    </button>
  ),
}));

const opened = {
  cardId: "listing-1",
  listingId: "listing-1",
  imageSrc: "https://example.com/loft.png",
  preview: "https://example.com/loft-small.png",
};

beforeEach(() => {
  useOpenedPhoto.setState({ photo: undefined });
});

describe("ListingCategory", () => {
  it("renders the icon, label and description", () => {
    const Icon = () => <span data-testid="icon" />;
    render(
      <ListingCategory icon={Icon} label="Beach" description="By the sea" />,
    );

    expect(screen.getByTestId("icon")).toBeInTheDocument();
    expect(screen.getByText("Beach")).toBeInTheDocument();
    expect(screen.getByText("By the sea")).toBeInTheDocument();
  });
});

describe("ListingCard", () => {
  it("shows the nightly price and links to the listing", () => {
    render(<ListingCard data={makeListing()} />);

    expect(screen.getByText("$ 120")).toBeInTheDocument();
    expect(screen.getByText("night")).toBeInTheDocument();
    expect(screen.getByText("Beach")).toBeInTheDocument();
    expect(screen.getByText("Americas, Peru")).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Americas, Peru" })).toHaveAttribute(
      "href",
      "/listings/listing-1",
    );
  });

  it("moves as a whole when the grid around it changes", () => {
    const { container } = render(<ListingCard data={makeListing()} />);

    // React only animates a boundary that sits above the card's own markup.
    expect(container.firstChild).toHaveAttribute("data-update", "card-move");
  });

  it("hands its photo over to the details page when opened", async () => {
    const { container } = render(<ListingCard data={makeListing()} />);
    const photo = screen.getByAltText("Listing");
    Object.defineProperties(photo, {
      complete: { value: true },
      currentSrc: { value: "https://example.com/loft-small.png" },
    });

    await userEvent.click(screen.getByRole("link"));

    expect(useOpenedPhoto.getState().photo).toEqual({
      cardId: "listing-1",
      listingId: "listing-1",
      imageSrc: "https://example.com/loft.png",
      preview: "https://example.com/loft-small.png",
    });
    expect(
      container.querySelector('[data-transition="listing-photo-listing-1"]'),
    ).toContainElement(photo);
  });

  it("shows what it had on screen when its photo comes back", () => {
    useOpenedPhoto.setState({ photo: opened });
    const { container } = render(
      <>
        <ListingCard data={makeListing()} />
        <ListingCard data={makeListing({ id: "listing-2" })} />
      </>,
    );

    expect(
      container.querySelectorAll('img[src="https://example.com/loft-small.png"]'),
    ).toHaveLength(1);
  });

  it("has no preview to hand over before its photo has loaded", async () => {
    render(<ListingCard data={makeListing()} />);
    Object.defineProperty(screen.getByAltText("Listing"), "complete", {
      value: false,
    });

    await userEvent.click(screen.getByRole("link"));

    expect(useOpenedPhoto.getState().photo?.preview).toBeUndefined();
  });

  it("names the photos of two trips to the same listing apart", () => {
    const { container } = render(
      <>
        <ListingCard data={makeListing()} reservation={makeReservation()} />
        <ListingCard
          data={makeListing()}
          reservation={makeReservation({ id: "reservation-2" })}
        />
      </>,
    );

    const names = [
      ...container.querySelectorAll<HTMLElement>(
        '[data-transition^="listing-photo-"]',
      ),
    ].map((element) => element.dataset.transition);
    expect(names).toEqual([
      "listing-photo-reservation-1",
      "listing-photo-reservation-2",
    ]);
  });

  it("falls back to a placeholder image", () => {
    render(<ListingCard data={makeListing({ imageSrc: "" })} />);

    expect(screen.getByAltText("Listing")).toHaveAttribute(
      "src",
      "/placeholder-image.jpg",
    );
  });

  it("shows the reservation total and dates instead of the nightly price", () => {
    render(
      <ListingCard data={makeListing()} reservation={makeReservation()} />,
    );

    expect(screen.getByText("$ 480")).toBeInTheDocument();
    expect(screen.queryByText("night")).not.toBeInTheDocument();
    expect(screen.getByText(/May 1, 2024 - May 5, 2024/)).toBeInTheDocument();
  });

  it("runs the action with the action id", async () => {
    const onAction = vi.fn();
    render(
      <ListingCard
        data={makeListing()}
        onAction={onAction}
        actionLabel="Delete property"
        actionId="listing-1"
        currentUser={makeUser()}
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Delete property" }),
    );

    expect(onAction).toHaveBeenCalledWith("listing-1");
    expect(useOpenedPhoto.getState().photo).toBeUndefined();
  });

  it("swallows the action while disabled", async () => {
    const onAction = vi.fn();
    render(
      <ListingCard
        data={makeListing()}
        onAction={onAction}
        actionLabel="Delete property"
        disabled
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Delete property" }),
    );

    expect(onAction).not.toHaveBeenCalled();
  });
});

describe("ListingHead", () => {
  it("renders the title, location and hero image", () => {
    render(
      <ListingHead
        title="Sunny loft"
        locationValue="PE"
        imageSrc="https://example.com/loft.png"
        id="listing-1"
        currentUser={makeUser()}
      />,
    );

    expect(screen.getByText("Sunny loft")).toBeInTheDocument();
    expect(screen.getByText("Americas, Peru")).toBeInTheDocument();
    expect(screen.getByAltText("Image")).toHaveAttribute(
      "src",
      "https://example.com/loft.png",
    );
  });
});

describe("ListingPhoto", () => {
  it("shows the clicked photo before the listing has arrived", () => {
    useOpenedPhoto.setState({ photo: opened });
    const { container } = render(<ListingPhoto listingId="listing-1" />);

    expect(screen.getByAltText("Image")).toHaveAttribute(
      "src",
      "https://example.com/loft.png",
    );
    expect(
      container.querySelector('img[src="https://example.com/loft-small.png"]'),
    ).toBeInTheDocument();
  });

  it("is named after the trip it was opened from", () => {
    useOpenedPhoto.setState({ photo: { ...opened, cardId: "reservation-1" } });
    const { container } = render(<ListingPhoto listingId="listing-1" />);

    expect(
      container.querySelector('[data-transition="listing-photo-reservation-1"]'),
    ).toBeInTheDocument();
  });

  it("ignores the photo of another listing", () => {
    useOpenedPhoto.setState({ photo: opened });
    const { container } = render(<ListingPhoto listingId="listing-2" />);

    expect(
      container.querySelector('[data-transition="listing-photo-listing-2"]'),
    ).toBeInTheDocument();
    expect(screen.queryByAltText("Image")).not.toBeInTheDocument();
    expect(screen.getByTestId("photo-placeholder")).toHaveClass("shimmer");
  });
});

describe("ListingInfo", () => {
  const baseProps = {
    user: makeUser(),
    description: "A very sunny loft",
    guestCount: 4,
    roomCount: 2,
    bathroomCount: 1,
    locationValue: "PE",
  };

  it("renders the host, the counts and the map", async () => {
    render(<ListingInfo {...baseProps} category={undefined} />);

    expect(screen.getByText("Hosted by Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByText("4 guests")).toBeInTheDocument();
    expect(screen.getByText("2 rooms")).toBeInTheDocument();
    expect(screen.getByText("1 bathrooms")).toBeInTheDocument();
    expect(await screen.findByTestId("map")).toHaveAttribute(
      "data-center",
      "[-10,-76]",
    );
  });

  it("renders the category when the listing has one", () => {
    const Icon = () => <span data-testid="category-icon" />;
    render(
      <ListingInfo
        {...baseProps}
        category={{
          label: "Beach",
          icon: Icon,
          description: "Close to the beach",
        }}
      />,
    );

    expect(screen.getByText("Close to the beach")).toBeInTheDocument();
  });

  it("leaves the map uncentred for an unknown location", async () => {
    render(
      <ListingInfo {...baseProps} locationValue="ZZ" category={undefined} />,
    );

    expect(await screen.findByTestId("map")).toHaveAttribute("data-center", "null");
  });
});

describe("ListingReservation", () => {
  const dateRange = {
    startDate: new Date("2024-05-01T00:00:00.000Z"),
    endDate: new Date("2024-05-05T00:00:00.000Z"),
    key: "selection",
  };

  it("renders the prices and submits", async () => {
    const onSubmit = vi.fn();
    render(
      <ListingReservation
        price={120}
        totalPrice={480}
        dateRange={dateRange}
        onChangeDate={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    expect(screen.getByText("$ 120")).toBeInTheDocument();
    expect(screen.getByText("$ 480")).toBeInTheDocument();
    expect(screen.getByTestId("date-range")).toHaveAttribute(
      "data-disabled-count",
      "0",
    );

    await userEvent.click(screen.getByRole("button", { name: "Reserve" }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("forwards the selected range and its disabled dates", async () => {
    const onChangeDate = vi.fn();
    render(
      <ListingReservation
        price={120}
        totalPrice={480}
        dateRange={dateRange}
        onChangeDate={onChangeDate}
        onSubmit={vi.fn()}
        disabled
        disabledDates={[new Date("2024-05-03T00:00:00.000Z")]}
      />,
    );

    expect(screen.getByTestId("date-range")).toHaveAttribute(
      "data-disabled-count",
      "1",
    );

    await userEvent.click(screen.getByTestId("date-range"));

    expect(onChangeDate).toHaveBeenCalledWith({ key: "selection" });
    expect(screen.getByRole("button", { name: "Reserve" })).toBeDisabled();
  });
});
