export function summarizeText(text) {
    const sentences = text.split('. ');
    const summaryLength = Math.ceil(sentences.length / 2);
    const summary = sentences.slice(0, summaryLength).join('. ') + (sentences.length > summaryLength ? '.' : '');
    return summary;
}