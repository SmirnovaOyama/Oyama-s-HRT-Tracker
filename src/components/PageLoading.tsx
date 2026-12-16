import { Waiting } from './Waiting';
import { PAGE_COLUMN } from './PageHeader';

/**
 * A page that is still on its way (its code is loaded when first opened):
 * the journal's wait, a dose's curve written out in rail ticks across the
 * column, with nothing at all for the first 300ms so a quick load never
 * flashes it.
 */
const PageLoading = () => (
    <div className={`${PAGE_COLUMN} flex flex-1 items-center py-16`}>
        <Waiting wide className="w-full" />
    </div>
);

export default PageLoading;
