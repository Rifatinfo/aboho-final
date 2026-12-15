export type Comment = {
  id: string;
  author: string;
  time: string;
  text: string;
  likes: number;
  replies: Comment[];
};
