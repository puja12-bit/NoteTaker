import { Link } from "wouter";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-3">
        <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto" />
        <h1 className="text-2xl font-bold text-foreground">Page Not Found</h1>
        <p className="text-muted-foreground">This page doesn't exist.</p>
        <Link href="/" className="inline-block text-primary hover:underline text-sm">
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
