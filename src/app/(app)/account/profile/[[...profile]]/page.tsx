import { UserProfile } from "@clerk/nextjs";

export default function ProfilePage() {
  return (
    <div className="px-6 py-10">
      <div className="mx-auto flex max-w-4xl justify-center">
        <UserProfile
          path="/account/profile"
          routing="path"
        />
      </div>
    </div>
  );
}