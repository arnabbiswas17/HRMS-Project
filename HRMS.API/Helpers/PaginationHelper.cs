using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace HRMS.API.Helpers
{
    public class PagedResult<T>
    {
        public List<T> Data { get; set; } = new List<T>();
        public int TotalCount { get; set; }
        public int Page { get; set; }
        public int PageSize { get; set; }
        public int TotalPages => (int)Math.Ceiling((double)TotalCount / PageSize);
        public bool HasNext => Page < TotalPages;
        public bool HasPrevious => Page > 1;
    }

    public static class PaginationHelper
    {
        public static async Task<PagedResult<T>> CreateAsync<T>(
            IQueryable<T> source, int page, int pageSize)
        {
            // We use await and Async methods here so it doesn't lock up your database!
            var count = await source.CountAsync();
            var items = await source
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            return new PagedResult<T>
            {
                Data = items,
                TotalCount = count,
                Page = page,
                PageSize = pageSize
            };
        }
    }
}