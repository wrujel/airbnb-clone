import EmptyState from "../components/EmptyState";

import getCurrentUser from "../actions/getCurrentUser";
import getReservations from "../actions/getReservations";
import TripsClient from "./TripsClient";

const TripsPage = async () => {
  const currentUser = await getCurrentUser();
  const reservations = await getReservations({
    userId: currentUser?.id,
  });

  if (!currentUser) {
    return (
      <EmptyState
        title="Unauthenticated User"
        subtitle="You can log in at the top right of the page."
      />
    );
  }

  if (reservations.length === 0) {
    return (
      <EmptyState
        title="No Trips found"
        subtitle="You have no trips scheduled."
      />
    );
  }

  return <TripsClient reservations={reservations} currentUser={currentUser} />;
};

export default TripsPage;
