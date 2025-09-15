// Location related types
export interface Location {
  latitude: number;
  longitude: number;
  address?: string;
  timestamp?: Date;
}

export interface GeoBounds {
  northeast: Location;
  southwest: Location;
}

export interface Region extends Location {
  latitudeDelta: number;
  longitudeDelta: number;
}
