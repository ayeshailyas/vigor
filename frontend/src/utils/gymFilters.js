// Choices offered on Explore Gyms: minimum average rating, and miles from you.
export const RATINGS = ["3", "4", "5"];
export const DISTANCES = ["1", "3", "5", "10", "25"];

export const distanceLabel = (miles) => `Within ${miles} ${miles === "1" ? "mile" : "miles"}`;
export const ratingLabel = (stars) => (stars === "5" ? "5 stars" : `${stars}+ stars`);
