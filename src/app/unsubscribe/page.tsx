import { Suspense } from "react";
import Link from "next/link";
import { CheckCircle2, AlertCircle, ArrowLeft, Mail } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Unsubscribe | Al Irshad",
  description: "Manage your email newsletter subscription preferences for Al Irshad.",
};

interface UnsubscribeContentProps {
  searchParams: Promise<{
    status?: string;
    email?: string;
    message?: string;
  }>;
}

async function UnsubscribeContent({ searchParams }: UnsubscribeContentProps) {
  const { status, email, message } = await searchParams;

  const isSuccess = status === "success";
  const isError = status === "error";

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-16 animate-fade-in">
      <div className="bg-white rounded-3xl border border-gray-100 p-8 sm:p-12 shadow-card max-w-lg w-full text-center">
        {isSuccess ? (
          <>
            <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center mb-6">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <h1 className="text-2xl font-bold font-serif text-primary mb-3">
              Unsubscribed Successfully
            </h1>

            <p className="text-sm text-secondary leading-relaxed mb-6">
              {email ? (
                <>
                  <strong className="text-primary">{email}</strong> has been removed from our newsletter list.
                </>
              ) : (
                "You have been removed from our newsletter list."
              )}{" "}
              You will no longer receive new article broadcasts or updates from Al Irshad.
            </p>

            <div className="pt-2 border-t border-gray-100 flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-accent text-white text-xs font-semibold hover:bg-accent-hover transition-colors shadow-royal"
              >
                <ArrowLeft className="w-4 h-4" />
                Return to Homepage
              </Link>
            </div>
          </>
        ) : isError ? (
          <>
            <div className="w-16 h-16 rounded-full bg-red-50 text-accent mx-auto flex items-center justify-center mb-6">
              <AlertCircle className="w-9 h-9" />
            </div>

            <h1 className="text-2xl font-bold font-serif text-primary mb-3">
              Unsubscribe Failed
            </h1>

            <p className="text-sm text-secondary leading-relaxed mb-6">
              {message || "We could not verify your unsubscribe request. The link may be invalid or expired."}
            </p>

            <div className="pt-2 border-t border-gray-100 flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-accent text-white text-xs font-semibold hover:bg-accent-hover transition-colors shadow-royal"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Home
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="w-16 h-16 rounded-full bg-accent-light text-accent mx-auto flex items-center justify-center mb-6">
              <Mail className="w-8 h-8" />
            </div>

            <h1 className="text-2xl font-bold font-serif text-primary mb-3">
              Newsletter Preferences
            </h1>

            <p className="text-sm text-secondary leading-relaxed mb-6">
              To unsubscribe, please use the personalized unsubscribe link included at the bottom of any email you received from Al Irshad.
            </p>

            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-accent text-white text-xs font-semibold hover:bg-accent-hover transition-colors shadow-royal"
            >
              <ArrowLeft className="w-4 h-4" />
              Return to Homepage
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

export default function UnsubscribePage(props: {
  searchParams: Promise<{
    status?: string;
    email?: string;
    message?: string;
  }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent" />
        </div>
      }
    >
      <UnsubscribeContent searchParams={props.searchParams} />
    </Suspense>
  );
}
