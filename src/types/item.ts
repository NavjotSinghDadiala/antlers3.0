export interface Owner {
  id: string;
  username: string;
}

export interface Item {
  id: string;
  slug: string;
  name: string;
  description: string;
  image?: string;
  location: string;
  category: string;
  type: string;
  isAvailable: boolean;
  owner?: Owner;
}
