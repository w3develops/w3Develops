import { Sparkles, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { setTimeout as delay } from 'node:timers/promises';
import { Suspense } from 'react';
import { Button } from "@/components/ui/button";
import AiNewsSummary from '@/components/AiNewsSummary';
import type { Metadata } from 'next';
import { after } from 'next/server';
import { pageMetadata } from '@/lib/site-pages';
import { loadNewsBrief } from '@/lib/news-editions';

// Rendered on each visit; the briefing is built once per news edition
export const dynamic = 'force-dynamic';

export const metadata: Metadata = pageMetadata('/news/ai-community-brief');

const BRIEF_RENDER_BUDGET_MS = 800;

async function BriefContent() {
    const pendingBrief = loadNewsBrief();
    const timer = new AbortController();
    // Some intermediaries buffer the HTML stream until the server finishes.
    const timeBudget = delay(BRIEF_RENDER_BUDGET_MS, undefined, { signal: timer.signal });
    const result = await Promise.race([pendingBrief, timeBudget]).finally(() => timer.abort());
    if (result === undefined) {
        after(async () => {
            await pendingBrief;
        });
        return <AiNewsSummary />;
    }
    return <AiNewsSummary initialBrief={result.data} />;
}

export default function AiCommunityBriefPage() {
    return (
        <div className="max-w-4xl mx-auto p-4 md:p-10 space-y-8">
            <div className="flex items-center gap-4">
                <Button asChild variant="ghost" size="sm" className="hover:bg-accent">
                    <Link href="/news" className="flex items-center gap-2">
                        <ArrowLeft className="h-4 w-4" />
                        Back to News Feed
                    </Link>
                </Button>
            </div>

            <div className="text-center space-y-4">
                <div className="bg-primary/10 p-4 rounded-full w-fit mx-auto">
                    <Sparkles className="h-10 w-10 text-primary fill-primary" />
                </div>
                <div className="space-y-2">
                    <h1 className="text-4xl md:text-5xl font-headline font-bold">
                        AI Community Briefing
                    </h1>
                    <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                        The tech headlines that matter to developers, sorted by topic and ranked by importance.
                    </p>
                </div>
            </div>

            <div className="pt-4 animate-in fade-in slide-in-from-bottom-4 duration-700">
                <Suspense fallback={
                    <p role="status" className="py-8 text-center text-muted-foreground">
                        Loading the latest headlines…
                    </p>
                }>
                    <BriefContent />
                </Suspense>
            </div>

            <footer className="pt-12 text-center border-t border-muted">
                <p className="text-sm text-muted-foreground">
                    Headlines are sorted and ranked by TypeSafe's Jev model, then written up automatically. This briefing refreshes eight times a day from global tech feeds.
                </p>
            </footer>
        </div>
    );
}
