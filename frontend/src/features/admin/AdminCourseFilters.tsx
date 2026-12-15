import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { CourseStatus } from '@/lib/types';

export type AdminStatusFilter = '' | CourseStatus;

const ALL_CATEGORIES_VALUE = '__ALL__';
const ALL_STATUS_VALUE = 'ALL';

export function AdminCourseFilters({
  searchInput,
  onSearchChange,
  selectedStatus,
  onStatusChange,
  selectedCategory,
  onCategoryChange,
  categories,
}: {
  searchInput: string;
  onSearchChange: (value: string) => void;
  selectedStatus: AdminStatusFilter;
  onStatusChange: (value: AdminStatusFilter) => void;
  selectedCategory: string;
  onCategoryChange: (value: string) => void;
  categories: string[];
}) {
  return (
    <div className="space-y-4 rounded-panel bg-surface shadow-panel p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchInput}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Tìm kiếm khóa học quản trị..."
            aria-label="Tìm kiếm khóa học quản trị"
            className={searchInput ? 'pl-10 pr-12' : 'pl-10 pr-4'}
          />
          {searchInput ? (
            <button
              type="button"
              aria-label="Xóa từ khóa"
              onClick={() => onSearchChange('')}
              className="absolute right-0 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-control text-ink-subtle hover:bg-surface-subtle hover:text-ink"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Tabs
            value={selectedStatus || ALL_STATUS_VALUE}
            onValueChange={(val) =>
              onStatusChange(val === ALL_STATUS_VALUE ? '' : (val as CourseStatus))
            }
          >
            <TabsList aria-label="Lọc theo trạng thái hiển thị">
              <TabsTrigger value={ALL_STATUS_VALUE}>Tất cả</TabsTrigger>
              <TabsTrigger value="PUBLISHED">Công khai</TabsTrigger>
              <TabsTrigger value="HIDDEN">Đang ẩn</TabsTrigger>
            </TabsList>
          </Tabs>

          {categories.length > 0 ? (
            <div className="w-48">
              <Select
                value={selectedCategory || ALL_CATEGORIES_VALUE}
                onValueChange={(val) =>
                  onCategoryChange(val === ALL_CATEGORIES_VALUE ? '' : val)
                }
              >
                <SelectTrigger aria-label="Lọc theo danh mục" className="h-11 bg-surface text-sm">
                  <SelectValue placeholder="Tất cả danh mục" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_CATEGORIES_VALUE}>Tất cả danh mục</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
