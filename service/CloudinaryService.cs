using CloudinaryDotNet;
using CloudinaryDotNet.Actions;

namespace BackEndSite1.Services
{
    public class CloudinaryService
    {
        private readonly Cloudinary _cloudinary;

        public CloudinaryService(IConfiguration config)
        {
            var account = new Account(
                config["CloudinarySettings:CloudName"],
                config["CloudinarySettings:ApiKey"],
                config["CloudinarySettings:ApiSecret"]
            );

            _cloudinary = new Cloudinary(account);
        }

        public async Task<string> UploadImagem(IFormFile arquivo)
        {
            await using var stream = arquivo.OpenReadStream();

            var uploadParams = new ImageUploadParams()
            {
                File = new FileDescription(arquivo.FileName, stream),
                Folder = "cardapio"
            };

            var resultado = await _cloudinary.UploadAsync(uploadParams);

            return resultado.SecureUrl.ToString();
        }
    }
}