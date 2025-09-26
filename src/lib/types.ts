// Common types for the application

export interface User {
  id: string;
  email: string;
  name: string;
  firstName: string;
  lastName: string;
  credits: number;
  created_at: string;
  updated_at: string;
}

export interface Thread {
  id: string;
  user_id: string;
  title: string;
  type: "dinver-ai" | "image-edit";
  created_at: string;
  updated_at: string;
  is_archived: boolean;
  location?: {
    latitude: number;
    longitude: number;
    cityName: string;
    address?: string;
  } | null;
}

export interface Message {
  id: string;
  thread_id: string;
  user_id: string;
  content: string;
  role: "user" | "assistant";
  created_at: string;
  metadata?: any;
}

export interface ImageVersion {
  id: string;
  thread_id: string;
  user_id: string;
  image_url: string;
  prompt: string;
  version_number: number;
  is_original?: boolean;
  created_at: string;
  metadata?: any;
}

export const generateId = (): string => {
  return crypto.randomUUID();
};
