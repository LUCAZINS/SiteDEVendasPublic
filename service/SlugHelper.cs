using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace BackEndSite1.Services
{
    public static class SlugHelper
    {
        public static string Generate(string? value)
        {
            if (string.IsNullOrWhiteSpace(value))
            {
                return "loja";
            }

            var normalized = value.Trim().ToLowerInvariant().Normalize(NormalizationForm.FormD);
            var builder = new StringBuilder();

            foreach (var ch in normalized)
            {
                var category = CharUnicodeInfo.GetUnicodeCategory(ch);
                if (category != UnicodeCategory.NonSpacingMark)
                {
                    builder.Append(ch);
                }
            }

            var ascii = builder
                .ToString()
                .Normalize(NormalizationForm.FormC);

            ascii = Regex.Replace(ascii, "[^a-z0-9]+", "-");
            ascii = ascii.Trim('-');

            return string.IsNullOrWhiteSpace(ascii) ? "loja" : ascii;
        }
    }
}
